#!/usr/bin/env bash
# Start (or resume) the in-page ChatGPT collection in the logged-in tab.
#
# Resume state is the export itself: every conversation already rendered under
# sources/chatgpt/ carries its `conversation_id:` in frontmatter, and `queue.py`
# subtracts those from the saved index, unless they changed since. So the recovery from a dead tab, a
# closed browser or an OpenAI rate-limit window is always the same: convert
# whatever parts landed, then run this again. Nothing unchanged is fetched twice.
#
# A run lists the account first, because the saved index knows neither the
# conversations started since nor the ones continued since. CHATGPT_RESUME=1
# injects the queue from that index instead: listing costs 21 requests against
# the same rate-limited endpoint the fetch loop needs, and on a resume that
# budget is better spent on conversations.
#
# Pace deliberately: OpenAI rate-limits this endpoint hard - four workers
# earned 23 x 429 in five conversations on 2026-08-22 - so one worker with a
# gap between requests is both kinder and, measured, no slower.
#
# Usage:  tools/chatgpt/run.sh [chrome-profile-directory]
# Env:    CHATGPT_WORKERS (default 1), CHATGPT_PACE ms (default 1500),
#         CHATGPT_INDEX (default ~/Downloads/chatgpt-index.json),
#         CHATGPT_RESUME=1 to continue from that index without listing,
#         CHATGPT_NO_OPEN=1 to exit 69 instead of opening Chrome

set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
# After the split, an engine-relative sources path found nothing and Git still
# reported success. The instance must supply its data directory and sources path.
DATA="${SYNTOPICA_DATA:-}"
if [ -z "$DATA" ] || [ ! -d "$DATA" ] || [ ! -f "$DATA/syntopica.config.json" ]; then
  echo "run: SYNTOPICA_DATA must name a directory containing syntopica.config.json" >&2
  exit 78
fi
if ! SOURCES=$(node "$DIR/../../src/config/print-configured-path-cli.ts" "$DATA" brain.sources 2>/dev/null); then
  echo "run: SYNTOPICA_DATA/syntopica.config.json must define brain.sources as a non-empty string in valid JSON" >&2
  exit 78
fi
CHATGPT_SOURCES="$SOURCES/chatgpt"
OUT="$CHATGPT_SOURCES"
PROFILE="${1:-${CHATGPT_CHROME_PROFILE:-Profile 1}}"
INDEX="${CHATGPT_INDEX:-$HOME/Downloads/chatgpt-index.json}"
WORKERS="${CHATGPT_WORKERS:-1}"
PACE="${CHATGPT_PACE:-4000}"

command -v chrome-cli >/dev/null 2>&1 || {
  echo "chrome-cli not installed (brew install chrome-cli)" >&2
  exit 1
}

# Pin the tab by id and never speak to "the active tab" again.
#
# Every chrome-cli call here used to take its default target: the active tab of
# the frontmost window. That is a moving target on a browser holding hundreds of
# tabs, and on 2026-08-25 it stalled the export for an hour - the active tab was
# AliExpress, so `window.__cgState` read `undefined`, the keeper concluded the
# collector had died, and each relaunch opened *another* chatgpt.com window
# while the queue stayed frozen at 624. Four relaunches, nothing fetched. This
# is the same default that produced the hollow X scrape, so it is now written
# down in the one place that can enforce it.
#
# The id is resolved once and remembered, because rediscovering it means an
# `info` call per tab and there were 640 of them.
TABFILE="${CHATGPT_TAB_FILE:-$HOME/.brain-chatgpt-tab}"
# Its modification time is when a run last opened Chrome; the keeper reads it.
OPENEDFILE="${CHATGPT_OPENED_FILE:-$HOME/.brain-chatgpt-opened}"

tab_url() { timeout 15 chrome-cli info -t "$1" 2>/dev/null | sed -n 's/^Url: //p'; }

TAB=""
if [ -f "$TABFILE" ]; then
  candidate="$(cat "$TABFILE" 2>/dev/null || true)"
  case "$(tab_url "$candidate")" in
    https://chatgpt.com/*) TAB="$candidate" ;;
  esac
fi

# The ids of every chatgpt.com tab, one per line, whatever window holds them.
chatgpt_tabs() {
  timeout 60 chrome-cli list links 2>/dev/null |
    sed -n -E 's#^\[([0-9]+:)?([0-9]+)\] https://chatgpt\.com/.*#\2#p' | sort
}

if [ -z "$TAB" ]; then
  if [ "${CHATGPT_NO_OPEN:-0}" = "1" ]; then
    echo "the pinned chatgpt.com tab is gone, and this run may not open Chrome" >&2
    exit 69
  fi
  # Only a tab that was not there before the opening is ours: one already open
  # may belong to another Chrome profile, so to another account. The active tab
  # says nothing either, because the operator may be typing in another window.
  before="$(chatgpt_tabs)"
  touch "$OPENEDFILE"
  open -na "Google Chrome" --args --profile-directory="$PROFILE" "https://chatgpt.com/"
  for _ in 1 2 3 4 5 6; do
    sleep "${CHATGPT_OPEN_WAIT:-8}"
    TAB="$(comm -13 <(printf '%s\n' "$before") <(chatgpt_tabs) | tail -1)"
    [ -z "$TAB" ] || break
  done
  if [ -z "$TAB" ]; then
    echo "could not open and pin a chatgpt.com tab" >&2
    exit 1
  fi
  printf '%s\n' "$TAB" > "$TABFILE"
fi
echo "pinned tab $TAB"

# Timed out rather than awaited: a tab Chrome has discarded for memory answers
# an AppleEvent never, and an unbounded wait there hangs the keeper instead of
# reporting a dead tab it could relaunch.
cg() { timeout 60 chrome-cli execute "$1" -t "$TAB" 2>/dev/null; }

# A second collector in the same tab would fetch everything twice and interleave
# two chunk counters onto one filename series. Refuse instead.
STATE="$(cg 'String(window.__cgState)' || true)"
case "$STATE" in
  fetching*|listing*|starting*)
    echo "a collector is already running in this tab: $STATE" >&2
    echo "reload the tab first if you mean to restart it" >&2
    exit 1
    ;;
esac

mkdir -p "$OUT"
QUEUE="${TMPDIR:-/tmp}/cg-queue.txt"
OPTIONS="window.__cgWorkers=$WORKERS; window.__cgPace=$PACE; String(0)"

if [ "${CHATGPT_RESUME:-0}" = "1" ] && [ -f "$INDEX" ]; then
  python3 "$DIR/queue.py" "$INDEX" "$OUT" > "$QUEUE"
  if [ ! -s "$QUEUE" ]; then
    echo "nothing left to fetch in $INDEX"
    exit 0
  fi
  # Compared with the account logged in now: another one would answer 404 for
  # every conversation of the queue.
  ACCOUNT="$(python3 "$DIR/listed_account.py" "$INDEX")"
  cg "window.__cgQueue=[]; window.__cgAccount=$ACCOUNT; $OPTIONS" >/dev/null
  while IFS= read -r slice; do
    cg "window.__cgQueue.push(...$slice); String(window.__cgQueue.length)" >/dev/null
  done < "$QUEUE"
  echo "queue: $(cg 'String(window.__cgQueue.length)') conversations"
else
  python3 "$DIR/exported.py" "$OUT" > "$QUEUE"
  cg "window.__cgQueue=null; window.__cgAccount=null; window.__cgExported=[]; $OPTIONS" >/dev/null
  while IFS= read -r slice; do
    cg "window.__cgExported.push(...$slice); String(window.__cgExported.length)" >/dev/null
  done < "$QUEUE"
  echo "listing the account; $(cg 'String(window.__cgExported.length)') conversations already exported"
fi

# chrome-cli can abort on the collector's answer after the page has started it,
# so the state the page publishes decides, not the exit status.
cg "$(node "$DIR/collect.js")" >/dev/null || true
STATE="$(cg 'String(window.__cgState)' || true)"
case "$STATE" in
  starting*|listing*|fetching*|DONE*) : ;;
  *)
    echo "the collector did not start (state=${STATE:-none})" >&2
    exit 1
    ;;
esac
echo "collector started (workers=$WORKERS pace=${PACE}ms)"
echo "poll with: chrome-cli execute 'String(window.__cgState)' -t $TAB"
