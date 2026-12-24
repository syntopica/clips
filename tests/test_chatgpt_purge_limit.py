"""What `purge.sh --limit` hands to the page, and which limits it refuses."""

import os
import subprocess

import pytest

from tests.chatgpt_tools_orca import chatgpt_tools_orca
from tests.chatgpt_tools_tools import TOOLS


@pytest.fixture
def purge(tmp_path):
    (tmp_path / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    (tmp_path / "s" / "chatgpt").mkdir(parents=True)
    environment, log = chatgpt_tools_orca(tmp_path, tab="page-1")

    def start(*arguments):
        result = subprocess.run(
            ["bash", str(TOOLS / "purge.sh"), *arguments],
            env={
                **os.environ,
                **environment,
                "SYNTOPICA_DATA": str(tmp_path),
                "CHATGPT_PURGE_CONFIRM": "yes-delete-my-conversations",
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
