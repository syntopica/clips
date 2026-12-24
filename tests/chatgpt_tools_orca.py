"""A stand-in `orca` for the ChatGPT scripts, and the environment that reaches it."""

import os

# Answers `eval` for the page named in $ORCA_LIVE, logs every script handed to it,
# and reports a collector as started once one was injected.
ORCA = """#!/bin/sh
[ "$1 $2" = "tab create" ] && {
  shift 2; echo "$*" >> "$HOME/created.log"
  echo '{"ok":true,"result":{"browserPageId":"page-new"}}'; exit 0
}
[ "$3" = "$ORCA_LIVE" ] || { echo '{"ok":false}'; exit 1; }
printf '%s\\n' "$5" | head -c 300 >> "$HOME/orca.log"; echo >> "$HOME/orca.log"
case "$5" in *collectConversations*) touch "$HOME/started" ;; esac
answer=idle; [ ! -e "$HOME/started" ] || answer=starting
[ "$5" != location.href ] || answer=https://chatgpt.com/
echo "{\\"ok\\":true,\\"result\\":{\\"result\\":\\"$answer\\"}}"
"""


def chatgpt_tools_orca(tmp_path, tab=None):
    """Install the stub, pin `tab` for the profile, and return (environment, log)."""
    stub = tmp_path / "bin" / "orca"
    stub.parent.mkdir(exist_ok=True)
    stub.write_text(ORCA)
    stub.chmod(0o755)
    state = tmp_path / ".brain-chatgpt" / "office"
    state.mkdir(parents=True)
    if tab:
        (state / "tab").write_text(f"{tab}\n")
    log = tmp_path / "orca.log"
    log.write_text("")
    return {
        "HOME": str(tmp_path),
        "TMPDIR": str(tmp_path),
        "PATH": f"{stub.parent}{os.pathsep}{os.environ['PATH']}",
        "CHATGPT_ORCA_PROFILE": "office",
        "CHATGPT_OPEN_WAIT": "0",
        "ORCA_LIVE": tab or "page-new",
    }, log
