"""Which tab `run.sh` pins when it has to open Chrome, and when it may not."""

import os
import subprocess

import pytest

from tests.chatgpt_tools_tools import TOOLS

# Tab 5 is another profile's chatgpt.com; the active tab is never a chatgpt one.
STUBS = {
    "chrome-cli": """#!/bin/sh
case "$1" in
  info) echo 'Id: 9'; echo 'Url: https://example.com/' ;;
  list) cat "$HOME/tabs" ;;
  execute) if [ -e "$HOME/ran" ]; then echo starting; else echo idle; fi
    case "$2" in *collectConversations*) touch "$HOME/ran" ;; esac ;;
esac
""",
    "open": """#!/bin/sh
echo opened >> "$HOME/opened.log"
echo '[1:7] https://chatgpt.com/' >> "$HOME/tabs"
""",
}


@pytest.fixture
def run(tmp_path):
    data = tmp_path / "data"
    (data / "s" / "chatgpt").mkdir(parents=True)
    (data / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    (tmp_path / "tabs").write_text("[1:5] https://chatgpt.com/c/other\n[9] https://example.com/\n")
    (tmp_path / "bin").mkdir()
    for name, body in STUBS.items():
        stub = tmp_path / "bin" / name
        stub.write_text(body)
        stub.chmod(0o755)

    def start(**environment):
        return subprocess.run(
            ["bash", str(TOOLS / "run.sh")],
            env={
                **os.environ,
                "HOME": str(tmp_path),
                "TMPDIR": str(tmp_path),
                "PATH": f"{tmp_path / 'bin'}{os.pathsep}{os.environ['PATH']}",
                "SYNTOPICA_DATA": str(data),
                "CHATGPT_INDEX": str(tmp_path / "index.json"),
                "CHATGPT_TAB_FILE": str(tmp_path / "tab"),
                "CHATGPT_OPENED_FILE": str(tmp_path / "opened"),
                "CHATGPT_OPEN_WAIT": "0",
                **environment,
            },
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

    return start


def test_the_tab_it_opened_is_pinned_while_another_one_is_active(run, tmp_path) -> None:
    result = run()

    assert result.returncode == 0, result.stderr
    assert (tmp_path / "tab").read_text() == "7\n"
    assert (tmp_path / "opened").exists()


def test_a_run_that_may_not_open_chrome_leaves_it_alone(run, tmp_path) -> None:
    assert run(CHATGPT_NO_OPEN="1").returncode == 69
    assert not (tmp_path / "opened.log").exists()
    assert not (tmp_path / "tab").exists()
