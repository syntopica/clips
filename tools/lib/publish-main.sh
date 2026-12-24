# shellcheck shell=bash
# Sourced, not run. `publish_main <repository>` pushes main to origin, rebasing
# it first when origin has moved on. It succeeds once origin has every commit;
# otherwise it prints why not, and the commits stay local for a later try.
#
# A dirty tree is the normal state of a shared checkout, so refusing one would
# stall every push. `--autostash` carries the uncommitted work over instead, but
# git exits 0 even when putting it back failed and left conflict markers, and it
# puts a staged change back unstaged. So the rebase waits when uncommitted work,
# staged or not, is on a path origin changed, or when anything but a wholly new
# file is staged.

# shellcheck source=tools/lib/checkout-blocked.sh
. "$(dirname "${BASH_SOURCE[0]}")/checkout-blocked.sh"

publish_main() {
  local repository="$1" incoming code
  checkout_blocked "$repository" && return 1
  if ! git -C "$repository" fetch -q origin; then
    echo "origin could not be fetched"
    return 1
  fi
  # A fetch takes long enough for another session to start something.
  checkout_blocked "$repository" && return 1
  incoming=0
  if git -C "$repository" rev-parse --quiet --verify refs/remotes/origin/main > /dev/null; then
    incoming=$(git -C "$repository" rev-list --count main..origin/main) || return 1
  fi
  if [ "$incoming" != 0 ]; then
    # Without --no-renames a renamed page is listed under its new name only.
    if [ -n "$(comm -12 \
        <(git -C "$repository" diff --no-renames --name-only HEAD | sort) \
        <(git -C "$repository" diff --no-renames --name-only HEAD...origin/main | sort))" ]; then
      echo "uncommitted work is on a page origin changed"
      return 1
    fi
    if git -C "$repository" status --porcelain | grep -Eq '^([MTDRCU]|A[^ ])'; then
      echo "uncommitted work is staged, and a rebase would unstage it"
      return 1
    fi
    # A new file in a directory origin renamed would come back as a conflict.
    # Git reports the autostash on stdout, which is for the reason here.
    git -C "$repository" -c merge.directoryRenames=false \
      rebase -q --autostash origin/main >&2
    code=$?
    if [ "$code" != 0 ]; then
      # Git exits 1 where its own rebase stops, and 128 when it refuses to start
      # because one is there already: that one is another session's.
      if [ "$code" = 1 ] && checkout_blocked "$repository" > /dev/null; then
        git -C "$repository" rebase --abort >&2
        echo "a local commit conflicts with origin; the rebase was undone"
      else
        echo "the rebase onto origin/main did not start"
      fi
      return 1
    fi
  fi
  git -C "$repository" push -q origin main && return 0
  echo "origin refused the push"
  return 1
}
