#!/usr/bin/env bash
# One unattended clips day: harvest newsletters, promote what the triage put in
# its Ingest bucket, commit the new captures, then ingest a bounded number of
# waiting clips behind the automatic review gate.
#
# Promotion writes clips without committing them, and ingest refuses a clip
# store whose main differs from origin/main, so the commit and push between the
# two steps is what lets the same run ingest what it captured.
#
# Every step is bounded by `timeout`, each clip separately (two hours: a clip is
# three worker jobs, each allowed 45 minutes), so one stuck model call costs
# one clip. An exhausted transport (exit 4) ends the ingest at once, and five
# escalations in a row end it: that is a quota wall or a systemic failure, and
# carrying on would park the whole queue in needs-claude for a person.
#
# Ingest exits 5 when a repository is out of step with its origin or holds
# captures no commit has, and 3 when another run holds the ingest lock. Other
# sessions sharing the checkout cause and clear both. Every clip would be refused
# the same way, so the run waits and tries the same clip again, two hours at most,
# and exits 5 if that did not help.
#
# Usage:  tools/daily/daily.sh
# Env:    SYNTOPICA_DATA instance directory (required)
#         CLIPS_DAILY_MAX clips to ingest per run (default 40)
#         CLIPS_DAILY_WAIT seconds between tries of a refused clip (default 600)

set -uo pipefail
DATA="${SYNTOPICA_DATA:-}"
if [ -z "$DATA" ] || [ ! -f "$DATA/syntopica.config.json" ]; then
  echo "daily: SYNTOPICA_DATA must name a directory containing syntopica.config.json" >&2
  exit 78
fi
MAX="${CLIPS_DAILY_MAX:-40}"
WAIT="${CLIPS_DAILY_WAIT:-600}"
MAX_WAITS=12
# Synthesis and review both go to the worker, whose queue ladder picks the
# model (owner decision 2026-10-05): agy first, then OpenRouter, then the
# local model. The ladder rests a model at its quota wall and falls through,
# so a spent agy quota no longer stops the run.
export CLIPS_SYNTHESIS_RUNNER="${CLIPS_SYNTHESIS_RUNNER:-worker}"
export CLIPS_REVIEW_RUNNER="${CLIPS_REVIEW_RUNNER:-worker}"
ENGINE="$(cd "$(dirname "$0")/../.." && pwd)"
# An array, not a function: `timeout` executes a program, so a `clips()`
# function was never called and every step ran whichever `clips` came first on
# PATH - this checkout only by coincidence, and `command not found` elsewhere.
CLIPS=(node "$ENGINE/bin/clips")
stamp() { date -u +%FT%TZ; }
# shellcheck source=tools/lib/publish-main.sh
. "$ENGINE/tools/lib/publish-main.sh"
cd "$DATA" || exit 1

# The 2026-10-09 run logged two clips and then nothing - no clip line, no
# `done:`, no `stop:` - and the machine had rebooted by evening. So every way
# out now leaves a line: a signal names itself, any other exit names its code
# and the step it was in, and each clip logs before it starts, so even a
# SIGKILL or a power loss leaves the clip it died on as the last line. Bash runs
# a trap only once the foreground child returns, so a signal to the process
# group (shutdown, `launchctl kill`) is logged as soon as the step dies.
step="start"
finished=0
on_exit() {
  code=$?
  [ "$finished" = 1 ] || echo "$(stamp) stop: exited with code $code during $step"
}
on_signal() {
  echo "$(stamp) stop: received SIG$1 during $step"
  finished=1
  exit $((128 + $2))
}
trap on_exit EXIT
trap 'on_signal TERM 15' TERM
trap 'on_signal HUP 1' HUP
trap 'on_signal INT 2' INT
echo "$(stamp) start: pid $$, booted $(sysctl -n kern.boottime 2>/dev/null | sed -n 's/.*} //p')"

step="read the configuration"
if ! ARCHIVE=$(node "$ENGINE/src/config/print-configured-path-cli.ts" "$DATA" clips.archive); then
  echo "daily: the configuration names no readable clips.archive" >&2
  exit 78
fi
PENDING="$ARCHIVE/clips/pending"
# The archive can be a repository of its own inside the instance's, and git run
# in the outer one lists nothing in a nested repository: the captures were never
# committed and the job reported no problem.
if ! REPOSITORY=$(git -C "$ARCHIVE" rev-parse --show-toplevel); then
  echo "daily: $ARCHIVE is not in a git repository" >&2
  exit 78
fi

step="harvest"
echo "$(stamp) harvest"
# The code is read before the next line runs: `$(stamp)` inside the echo
# resets `$?`, which logged every harvest and promote as exit=0 until
# 2026-10-11, including promote runs that captured nothing.
timeout --kill-after=30s 7200 "${CLIPS[@]}" harvest < /dev/null
code=$?
echo "$(stamp) harvest exit=$code"
step="promote"
echo "$(stamp) promote"
timeout --kill-after=30s 3600 "${CLIPS[@]}" harvest --promote < /dev/null
code=$?
echo "$(stamp) promote exit=$code"

# Commits of captures no remote has, whichever run made them.
unpushed_captures() {
  [ -n "$(git -C "$REPOSITORY" remote)" ] || { echo 0; return; }
  git -C "$REPOSITORY" rev-list --count main --not --remotes -- "$PENDING"
}

# Commits the files listed in $1, if any.
commit_captures() {
  [ -s "$1" ] || return 0
  git -C "$REPOSITORY" --literal-pathspecs add --pathspec-from-file="$1" --pathspec-file-nul
  # Only the captures: another session's staged files share this index.
  if git -C "$REPOSITORY" --literal-pathspecs commit -q \
    --pathspec-from-file="$1" --pathspec-file-nul \
    -m "chore(clips): capture the $(date +%F) newsletter harvest"; then
    echo "$(stamp) committed $(tr '\0' '\n' < "$1" | grep -c metadata.json) new clips"
  else
    echo "$(stamp) the commit of the new clips was refused; they stay staged for the next try"
  fi
}

# Commits and pushes whatever is left to publish. A refusal is not the end:
# ingest then exits 5, and this runs again before each new try.
publish_captures() {
  local new reason
  new=$(mktemp)
  # New files, and those a refused commit left staged: the next run used to look
  # for untracked files only and never saw them again. NUL-separated, because git
  # quotes a name with an accent in it otherwise.
  {
    git -C "$REPOSITORY" ls-files -z --others --exclude-standard --full-name -- "$PENDING"
    git -C "$REPOSITORY" diff -z --cached --name-only --diff-filter=A -- "$PENDING"
  } > "$new"
  if [ -s "$new" ] || [ "$(unpushed_captures)" != 0 ]; then
    if reason=$(checkout_blocked "$REPOSITORY"); then
      echo "$(stamp) $reason; the new clips are committed and pushed once it is clear"
    else
      commit_captures "$new"
      if [ "$(unpushed_captures)" != 0 ] && ! reason=$(publish_main "$REPOSITORY"); then
        echo "$(stamp) $reason"
        echo "$(stamp) the push of the new clips was refused; it is retried while ingest waits"
      fi
    fi
  fi
  rm -f "$new"
}

step="publish the captures"
publish_captures

# Oldest capture first. `clips status --items` names clips by an opaque id that
# `--clip` does not accept, so the ULIDs come from the store itself.
step="list pending"
if ! pending=$(python3 "$ENGINE/tools/daily/pending_clip_ids.py" "$PENDING"); then
  finished=1
  echo "$(stamp) stop: the waiting clips could not be listed"
  exit 1
fi
echo "$(stamp) pending: $(printf '%s\n' "$pending" | grep -c .) clips, at most $MAX this run"
streak=0
count=0
waits=0
for id in $pending; do
  [ "$count" -ge "$MAX" ] && break
  count=$((count + 1))
  step="ingest $id"
  echo "$(stamp) $id start"
  while :; do
    out=$(timeout --kill-after=30s 7200 "${CLIPS[@]}" ingest --auto-review --clip "$id" 2>&1 < /dev/null)
    code=$?
    reason=$(printf '%s\n' "$out" | grep . | tail -1 | cut -c1-300)
    [ "$code" = 3 ] || [ "$code" = 5 ] || break
    if [ "$waits" -ge "$MAX_WAITS" ]; then
      if [ "$code" = 3 ]; then
        echo "$(stamp) stop: another run kept the ingest lock: $reason"
      else
        echo "$(stamp) stop: a repository stayed out of step with its origin: $reason"
      fi
      finished=1
      exit 5
    fi
    waits=$((waits + 1))
    echo "$(stamp) $id waits ${WAIT}s ($waits/$MAX_WAITS): $reason"
    sleep "$WAIT"
    # Not while another run holds the lock: a rebase would move main under it.
    [ "$code" = 3 ] || publish_captures
  done
  outcome=$(printf '%s\n' "$out" | sed -n "s/^$id: //p" | tail -1)
  echo "$(stamp) $id exit=$code outcome=${outcome:-none}"
  # Without an outcome the last line is the only trace of why.
  [ -n "$outcome" ] || echo "$(stamp) $id reason: $reason"
  # Exit 4: the worker ladder fell to a local model too small for the prompt,
  # so every later clip would burn its time and fail the same way. The clip is
  # still pending; tomorrow's run starts with it.
  if [ "$code" = 4 ]; then
    echo "$(stamp) stop: the synthesis transport is exhausted"
    finished=1
    exit 4
  fi
  if [ "$outcome" = "needs-claude" ] || [ "$code" = 124 ]; then
    streak=$((streak + 1))
  else
    streak=0
  fi
  if [ "$streak" -ge 5 ]; then
    echo "$(stamp) stop: five escalations in a row"
    finished=1
    exit 3
  fi
done
finished=1
echo "$(stamp) done: $count clips attempted"
