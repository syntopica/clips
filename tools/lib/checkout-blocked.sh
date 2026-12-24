# shellcheck shell=bash
# Sourced, not run. `checkout_blocked <repository>` succeeds, and prints why,
# when an unattended job must not commit, rebase or push there now: a person or
# another session shares the checkout and is in the middle of something. A commit
# made on their branch or on a stopped rebase is missing from main, and a rebase
# aborted on their behalf throws their resolution away. Everything it names is
# cleared by whoever caused it, so the caller waits and tries again.

checkout_blocked() {
  local repository="$1" state branch
  for state in rebase-merge:rebase rebase-apply:rebase MERGE_HEAD:merge \
    CHERRY_PICK_HEAD:cherry-pick REVERT_HEAD:revert; do
    if [ -e "$(git -C "$repository" rev-parse --path-format=absolute --git-path "${state%%:*}")" ]; then
      echo "a ${state##*:} is in progress in $repository"
      return 0
    fi
  done
  branch=$(git -C "$repository" symbolic-ref --quiet --short HEAD)
  if [ "$branch" != main ]; then
    echo "$repository is on ${branch:-no branch}, expected main"
    return 0
  fi
  if [ -n "$(git -C "$repository" ls-files --unmerged)" ]; then
    echo "$repository has unresolved conflicts"
    return 0
  fi
  return 1
}
