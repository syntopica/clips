#!/usr/bin/env bash
# Export every ChatGPT account named in CHATGPT_ORCA_PROFILES, one after another.
#
# One at a time because the keepers convert into, and commit to, the same
# directory. There is no default list: the accounts are the instance's choice.
#
# Usage:  CHATGPT_ORCA_PROFILES="<orca-profile-id> ..." tools/chatgpt/keep-accounts.sh
set -uo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
read -ra profiles <<< "${CHATGPT_ORCA_PROFILES:-}"
if [ "${#profiles[@]}" = 0 ]; then
  echo "keep-accounts: CHATGPT_ORCA_PROFILES must name at least one Orca browser profile" >&2
  exit 78
fi

failed=0
for profile in "${profiles[@]}"; do
  CHATGPT_ORCA_PROFILE="$profile" bash "$DIR/keeper.sh"
  status=$?
  # Another keeper holds the lock, and it would refuse the other accounts too.
  [ "$status" != 75 ] || exit 75
  [ "$status" = 0 ] || failed=$status
done
exit "$failed"
