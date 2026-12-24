# shellcheck shell=bash
# page_eval <orca-page-id> <javascript>: print what the script evaluates to.
#
# The pages live in Orca's embedded browser, which holds a signed-in profile per
# account and opens a tab behind the visible one. The scripts used to drive the
# operator's own Chrome, which took the screen each time and, with no profile
# named, exported whichever account a hard-coded default pointed at.
page_eval() {
  local answer
  answer="$(timeout 60 orca eval --page "$1" --expression "$2" --json 2>/dev/null)" || return 1
  jq -er '.result.result' <<< "$answer"
}
