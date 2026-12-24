"""How `run.sh` starts the collector: listing the account, or resuming a queue."""

import json
import os
import subprocess

import pytest

from tests.chatgpt_tools_exported_page import exported_page
from tests.chatgpt_tools_orca import chatgpt_tools_orca
from tests.chatgpt_tools_tools import TOOLS


@pytest.fixture
def run(tmp_path):
    data = tmp_path / "data"
    data.mkdir()
    (data / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    exported_page(data / "s" / "chatgpt", "one.md", "id-1", "2026-08-20T12:00:00+00:00")
    stubbed, log = chatgpt_tools_orca(tmp_path, tab="page-1")

    def start(summaries, **environment):
        (tmp_path / ".brain-chatgpt/office/chatgpt-index.json").write_text(
            json.dumps({"account": 'w "1" u', "summaries": summaries})
        )
        result = subprocess.run(
            ["bash", str(TOOLS / "run.sh")],
            env={
                **os.environ,
                **stubbed,
                "SYNTOPICA_DATA": str(data),
                **environment,
            },
            capture_output=True,
            text=True,
            timeout=30,
            check=True,
        )
        return result.stdout, log.read_text()

    return start


def test_a_run_lists_the_account_even_with_a_saved_index(run) -> None:
    _, sent = run([{"id": "id-1"}])

    assert "window.__cgQueue=null; window.__cgAccount=null;" in sent
    assert 'window.__cgExported.push(...[["id-1",1787227200.0]])' in sent
    assert "collectConversations" in sent


def test_a_resume_injects_the_queue_from_the_saved_index(run) -> None:
    _, sent = run([{"id": "id-2"}], CHATGPT_RESUME="1")

    assert 'window.__cgAccount="w \\"1\\" u";' in sent
    assert 'window.__cgQueue.push(...[{"id":"id-2"' in sent
    assert "collectConversations" in sent


def test_a_resume_with_nothing_left_starts_no_collector(run) -> None:
    printed, sent = run([{"id": "id-1"}], CHATGPT_RESUME="1")

    assert "nothing left to fetch" in printed
    assert "collectConversations" not in sent
