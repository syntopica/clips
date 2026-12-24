#!/usr/bin/env bash
# Keep the ChatGPT export going unattended, and preserve whatever it produces.
#
# Two capabilities, deliberately in one script, because only one of them can be
# blocked. Converting parts to markdown and committing them is plain file work
# that runs anywhere. Restarting a dead collector needs `chrome-cli`, which
# needs AppleEvents, which macOS TCC denies to a launchd job - the failure this
# repository already recorded for the X bookmarks LaunchAgent (`Abort trap: 6`,
# no foreground app to raise the Automation prompt against). A process detached
# from an interactive shell keeps the grant; a LaunchAgent does not.
#
# So run it both ways. The detached copy holds the lock and can do everything.
# If it dies, the LaunchAgent copy takes the lock on its next tick and keeps
# converting, committing and pushing - degraded, but nothing already fetched is
# ever stranded in ~/Downloads.
#
# Usage:  tools/chatgpt/keeper.sh
# Env:    KEEPER_INTERVAL seconds (default 300), KEEPER_BATCH files (default 100)

set -uo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
# After the split, an engine-relative sources path found nothing and Git still
# reported success. The instance must supply its data directory and sources path.
DATA="${SYNTOPICA_DATA:-}"
if [ -z "$DATA" ] || [ ! -d "$DATA" ] || [ ! -f "$DATA/syntopica.config.json" ]; then
  echo "keeper: SYNTOPICA_DATA must name a directory containing syntopica.config.json" >&2
  exit 78
fi
if ! SOURCES=$(node "$DIR/../../src/config/print-configured-path-cli.ts" "$DATA" brain.sources 2>/dev/null); then
  echo "keeper: SYNTOPICA_DATA/syntopica.config.json must define brain.sources as a non-empty string in valid JSON" >&2
  exit 78
fi
CHATGPT_SOURCES="$SOURCES/chatgpt"
OUT="$CHATGPT_SOURCES"
INDEX="${CHATGPT_INDEX:-$HOME/Downloads/chatgpt-index.json}"
INTERVAL="${KEEPER_INTERVAL:-300}"
BATCH="${KEEPER_BATCH:-100}"
LOCK="$HOME/.brain-chatgpt-keeper.lock"
LOG="${KEEPER_LOG:-$DATA/../.brain-chatgpt-keeper.log}"
BEAT="$HOME/.brain-chatgpt-keeper.beat"
OPENEDFILE="${CHATGPT_OPENED_FILE:-$HOME/.brain-chatgpt-opened}"

say() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*" >> "$LOG"; }

# Atomic lock. A stale one - owner gone - is reclaimed rather than obeyed, so a
# killed detached copy does not lock the LaunchAgent out forever.
if ! mkdir "$LOCK" 2>/dev/null; then
  owner=$(cat "$LOCK/pid" 2>/dev/null || echo "")
  if [ -n "$owner" ] && kill -0 "$owner" 2>/dev/null; then
    # 75 (EX_TEMPFAIL), not 0. Under the LaunchAgent this is the standby copy
    # finding the detached one alive, and it must be restarted later so it can
    # take over if that one dies - a clean exit would retire it permanently,
    # because KeepAlive here is SuccessfulExit=false.
    exit 75
  fi
  say "reclaiming stale lock from pid ${owner:-unknown}"
  rm -rf "$LOCK"; mkdir "$LOCK" 2>/dev/null || exit 0
fi
echo $$ > "$LOCK/pid"
# Only its own: a lock another keeper has taken since is not this one's to free.
release_lock() {
  [ "$(cat "$LOCK/pid" 2>/dev/null)" = "$$" ] && rm -rf "$LOCK"
}
# A trap that does not exit returns to the loop: told to stop, the keeper gave up
# its lock and went on working beside the copy that then took it.
trap release_lock EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

# Hold the machine awake for as long as this keeper lives, and no longer. A Mac
# kept awake by a job that has finished is a job that outstayed its reason.
caffeinate -dimsu -w $$ &
say "keeper started (pid $$, interval ${INTERVAL}s, batch $BATCH)"

remaining() {
  python3 "$DIR/queue.py" "$INDEX" "$OUT" 2>&1 >/dev/null | sed -n 's/^\([0-9]*\) to fetch.*/\1/p'
}

# shellcheck source=tools/lib/publish-main.sh
. "$DIR/../lib/publish-main.sh"

# Commits of exported pages no remote has, whichever run made them.
unpushed() {
  [ -n "$(git -C "$DATA" remote)" ] || { echo 0; return; }
  git -C "$DATA" rev-list --count main --not --remotes -- "$CHATGPT_SOURCES" 2>/dev/null || echo 0
}

# Exported pages with a change no commit has.
uncommitted() {
  # `--untracked-files=all`: git collapses a wholly-untracked directory into
  # a single `?? sources/chatgpt/` line, so the default count says 1 for two
  # thousand new files and the batch threshold never fires. The optional quote
  # closes a name git had to quote.
  git -C "$DATA" status --porcelain --untracked-files=all -- "$CHATGPT_SOURCES" | grep -c '\.md"\{0,1\}$'
}

# Pages and commits still to publish; the export is complete only at 0.
unpublished() { echo $(($(uncommitted) + $(unpushed))); }

publish() {
  local new reason
  new=$(uncommitted)
  [ "$new" -ge "$1" ] || [ "$(unpushed)" != 0 ] || return 0
  # Before the commit too: it would land on another session's branch or rebase.
  if reason=$(checkout_blocked "$DATA"); then
    say "$reason; nothing is committed or pushed until it is clear"
    return 0
  fi
  if [ "$new" -ge "$1" ]; then
    commit_pages "$new" || return 1
  fi
  [ "$(unpushed)" = 0 ] || push_pages
}

commit_pages() {
  # Explicit paths only. `git add -A` here would sweep whatever another session
  # has dirty into an unattended commit, which is the one thing CLAUDE.md
  # forbids outright.
  if ! git -C "$DATA" add -- "$CHATGPT_SOURCES"; then
    say "the new pages could not be staged; will retry"
    return 0
  fi
  local commit_output
  if ! commit_output=$(node "$DIR/../../src/git/commit-chatgpt-export-cli.ts" "$DATA" "$1" "$CHATGPT_SOURCES" 2>&1); then
    say "$commit_output"
    printf '%s\n' "$commit_output" >&2
    return 1
  fi
  say "committed $1 conversations"
}

push_pages() {
  local reason
  if reason=$(publish_main "$DATA" 2>/dev/null); then
    say "pushed"
  else
    say "not pushed: $reason; the commits stay local, will retry"
  fi
}

while true; do
  # Drain before converting: the collector's chunks live in the page until this
  # writes them out, and a tab that dies with an undrained vault loses them.
  #
  # This is why the tick is short (120s) and why shortening it buys nothing else.
  # The collector sleeps its rate-limit cooldown *inside the page* - `cooling
  # 15min WAITING 900000ms` - so a faster tick cannot make it fetch sooner; the
  # binding limit is the account's per-window budget, measured at bursts of
  # ~17-23 conversations followed by a 15-minute wait. What the tick does buy is
  # exposure: an undrained chunk is 10 conversations that exist only in the tab,
  # and re-earning them after a tab death costs the one resource that cannot be
  # bought back. Draining costs no request against OpenAI at all.
  bash "$DIR/drain.sh" "$(dirname "$INDEX")" >> "$LOG" 2>&1
  python3 "$DIR/convert.py" "$(dirname "$INDEX")" >> "$LOG" 2>&1
  left=$(remaining)
  echo "$(date '+%s') remaining=${left:-?}" > "$BEAT"

  # Only an index listed since this keeper started can say that nothing is left:
  # an older one knows nothing of the conversations started or continued since.
  resume=0
  [ "$INDEX" -nt "$LOCK/pid" ] && resume=1

  if [ "${left:-1}" = "0" ] && [ "$resume" = "1" ]; then
    publish 1 || exit 1
    python3 "$DIR/queue.py" "$INDEX" "$OUT" 2>&1 >/dev/null | grep '^gave up on' >> "$LOG"
    if [ "$(unpublished)" = 0 ]; then
      say "export complete; nothing left to fetch"
      exit 0
    fi
    say "nothing left to fetch; staying until everything is pushed"
    sleep "$INTERVAL" &
    wait $!
    continue
  fi

  publish "$BATCH" || exit 1

  # Polled against the pinned tab, never the active one: reading the browser's
  # foreground made a live collector look dead every time the operator switched
  # tabs, and the relaunch that followed opened another window instead.
  TAB="$(cat "${CHATGPT_TAB_FILE:-$HOME/.brain-chatgpt-tab}" 2>/dev/null || true)"
  if [ -n "$TAB" ]; then
    state=$(timeout 60 chrome-cli execute 'String(window.__cgState)' -t "$TAB" 2>/dev/null || echo "no-chrome-cli")
  else
    state="no-pinned-tab"
  fi
  case "$state" in
    fetching*|listing*|starting*) : ;;
    *)
      # Attempted even when chrome-cli just failed: the attempt's own failure is
      # the honest record of whether this copy has the Automation grant. Opening
      # Chrome takes the operator's screen, so it is allowed once a day: on
      # 2026-12-24 every tick opened another window.
      no_open=0
      [ -z "$(find "$OPENEDFILE" -mmin -1440 2>/dev/null)" ] || no_open=1
      say "collector not running (state=$state); relaunching (resume=$resume, ${left:-?} left in the index)"
      CHATGPT_NO_OPEN=$no_open CHATGPT_RESUME=$resume CHATGPT_WORKERS=1 CHATGPT_PACE=4000 bash "$DIR/run.sh" >> "$LOG" 2>&1
      case $? in
        0) say "relaunched" ;;
        69)
          # Waiting for tomorrow's opening would hold the machine awake all day.
          publish 1 || exit 1
          say "no chatgpt.com tab, and Chrome was already opened in the last day; stopping until the next start"
          exit 0
          ;;
        *) say "relaunch failed; the lines above say why" ;;
      esac
      ;;
  esac

  # Backgrounded and waited on, not called directly: bash defers a trap until
  # the running foreground command returns, so a plain `sleep 300` swallows
  # SIGTERM for up to five minutes and the lock outlives the request to stop.
  sleep "$INTERVAL" &
  wait $!
done
