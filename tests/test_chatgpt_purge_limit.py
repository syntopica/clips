"""What `purge.sh --limit` hands to the page, and which limits it refuses."""

import os
import subprocess

import pytest

from tests.chatgpt_tools_tools import TOOLS

CHROME_CLI = """#!/bin/sh
case "$1" in
  info) echo 'Url: https://chatgpt.com/' ;;
  execute) printf '%s\\n' "$2" | head -c 300 >> "$CHROME_LOG"; echo idle ;;
esac
"""


@pytest.fixture
def purge(tmp_path):
    (tmp_path / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    (tmp_path / "s" / "chatgpt").mkdir(parents=True)
    chrome = tmp_path / "bin" / "chrome-cli"
    chrome.parent.mkdir()
    chrome.write_text(CHROME_CLI)
    chrome.chmod(0o755)
    (tmp_path / "tab").write_text("7")
    log = tmp_path / "chrome.log"
    log.write_text("")

    def start(*arguments):
        result = subprocess.run(
            ["bash", str(TOOLS / "purge.sh"), *arguments],
            env={
                **os.environ,
                "PATH": f"{chrome.parent}{os.pathsep}{os.environ['PATH']}",
                "TMPDIR": str(tmp_path),
                "SYNTOPICA_DATA": str(tmp_path),
                "CHATGPT_TAB_FILE": str(tmp_path / "tab"),
                "CHATGPT_PURGE_CONFIRM": "yes-delete-my-conversations",
                "CHROME_LOG": str(log),
            },
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
        return result, log.read_text()

    return start


def test_the_page_is_told_the_limit_and_keeps_the_whole_queue(purge) -> None:
    result, sent = purge("--limit", "50")

    assert result.returncode == 0
    assert "window.__cgPurgeLimit=50;" in sent
    assert "slice(" not in sent.split("async function")[0]


def test_without_a_limit_that_of_an_earlier_run_is_cleared(purge) -> None:
    _, sent = purge()

    assert "window.__cgPurgeLimit=0;" in sent


@pytest.mark.parametrize("limit", ["0", "ten", "-5", "1.5", ""])
def test_a_limit_that_is_not_a_count_deletes_nothing(purge, limit) -> None:
    result, sent = purge("--limit", limit)

    assert result.returncode == 1
    assert "--limit needs a" in result.stderr
    assert sent == ""
