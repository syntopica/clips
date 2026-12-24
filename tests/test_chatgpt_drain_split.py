"""A vault entry cut in the middle of an emoji still arrives as it was."""

import json
import os
import subprocess

from tests.chatgpt_tools_tools import TOOLS

# Evaluates the script against a `window` kept in a file between calls, and
# answers as `orca eval --json` does.
ORCA = """#!/usr/bin/env node
const fs = require('fs')
const file = process.env.HOME + '/window.json'
const window = JSON.parse(fs.readFileSync(file, 'utf8'))
const result = eval(process.argv[6])
fs.writeFileSync(file, JSON.stringify(window))
console.log(JSON.stringify({ ok: true, result: { result } }))
"""


def test_an_emoji_across_two_slices_survives(tmp_path) -> None:
    exported = [{"text": "x" + "\N{GRINNING FACE}" * 60000 + '\n"end\\'}]
    entry = {"name": "part.json", "json": json.dumps(exported, ensure_ascii=False)}
    (tmp_path / "window.json").write_text(json.dumps({"__cgVault": [entry]}))
    (tmp_path / "tab").write_text("page-1\n")
    stub = tmp_path / "bin" / "orca"
    stub.parent.mkdir()
    stub.write_text(ORCA)
    stub.chmod(0o755)

    subprocess.run(
        ["bash", str(TOOLS / "drain.sh"), str(tmp_path)],
        env={
            **os.environ,
            "HOME": str(tmp_path),
            "PATH": f"{stub.parent}{os.pathsep}{os.environ['PATH']}",
        },
        timeout=30,
        check=True,
    )

    assert json.loads((tmp_path / "part.json").read_text()) == exported
    assert json.loads((tmp_path / "window.json").read_text()) == {"__cgVault": []}
