"""Run the keeper's publication functions without starting its browser loop."""

import os
import subprocess

from tests.chatgpt_tools_tools import TOOLS


def keeper_publish(repository, log, then=""):
    """`publish 1` of tools/chatgpt/keeper.sh in `repository`, then `then`."""
    keeper = (TOOLS / "keeper.sh").read_text(encoding="utf-8")
    say = keeper.split("\nsay() {", 1)[1].split("\n", 1)[0]
    publication = keeper.split("\n# shellcheck source=", 1)[1].split("\nwhile true; do", 1)[0]
    script = f"say() {{{say}\n# {publication}\npublish 1 || exit 1\n{then}"
    return subprocess.run(
        ["bash", "-uo", "pipefail", "-c", script],
        cwd=repository.parent,
        env={
            **os.environ,
            "DATA": str(repository),
            "DIR": str(TOOLS),
            "CHATGPT_SOURCES": "sources/chatgpt",
            "LOG": str(log),
        },
        capture_output=True,
        text=True,
        timeout=30,
        check=False,
    )
