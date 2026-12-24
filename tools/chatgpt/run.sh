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
# Usage:  CHATGPT_ORCA_PROFILE=<id> tools/chatgpt/run.sh
#         (`orca tab profile list` prints the ids; one profile per account)
# Env:    CHATGPT_WORKERS (default 1), CHATGPT_PACE ms (default 1500),
#         CHATGPT_RESUME=1 to continue from the saved index without listing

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
PROFILE="${CHATGPT_ORCA_PROFILE:-}"
[ -n "$PROFILE" ] || {
  echo "run: CHATGPT_ORCA_PROFILE must name the Orca browser profile of the account" >&2
  exit 78
}
STATE_DIR="$HOME/.brain-chatgpt/$PROFILE"
INDEX="$STATE_DIR/chatgpt-index.json"
WORKERS="${CHATGPT_WORKERS:-1}"
PACE="${CHATGPT_PACE:-4000}"

command -v orca >/dev/null 2>&1 || {
  echo "the orca command is not on PATH" >&2
  exit 1
}
# shellcheck source=tools/lib/page-eval.sh
. "$DIR/../lib/page-eval.sh"

# Pin the page by id and never speak to "the active tab". Asking for whatever tab
# was in front stalled the export for an hour on 2026-08-25, and each relaunch
# opened one more window. A page of another account is worse than none, so the id
# is kept per profile.
TABFILE="$STATE_DIR/tab"
mkdir -p "$STATE_DIR"
TAB="$(cat "$TABFILE" 2>/dev/null || true)"
case "$([ -z "$TAB" ] || page_eval "$TAB" location.href)" in
  https://chatgpt.com/*) ;;
  *)
    TAB="$(orca tab create --url https://chatgpt.com/ --profile "$PROFILE" \
      --worktree "path:$(cd "$DIR/../.." && pwd)" --json | jq -er '.result.browserPageId')" || {
      echo "could not open a chatgpt.com tab in the Orca profile $PROFILE" >&2
      exit 1
    }
    printf '%s\n' "$TAB" > "$TABFILE"
    sleep "${CHATGPT_OPEN_WAIT:-10}"
    ;;
esac
echo "pinned page $TAB"

cg() { page_eval "$TAB" "$1"; }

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

# Ending on a string returns at once: the collector is a promise that settles
# hours later. The state the page publishes decides, not the exit status.
cg "$(node "$DIR/collect.js")
String(0)" >/dev/null || true
STATE="$(cg 'String(window.__cgState)' || true)"
case "$STATE" in
  starting*|listing*|fetching*|DONE*) : ;;
  *)
    echo "the collector did not start (state=${STATE:-none})" >&2
    exit 1
    ;;
esac
echo "collector started (workers=$WORKERS pace=${PACE}ms)"
echo "poll with: orca eval --page $TAB --expression 'String(window.__cgState)'"
