"""Which account `run.sh` opens a page in, and when it reuses the pinned one."""

import os
import subprocess

import pytest

from tests.chatgpt_tools_orca import chatgpt_tools_orca
from tests.chatgpt_tools_tools import TOOLS


@pytest.fixture
def run(tmp_path):
    (tmp_path / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    (tmp_path / "s" / "chatgpt").mkdir(parents=True)

    def start(tab=None, **environment):
        stubbed, _ = chatgpt_tools_orca(tmp_path, tab=tab)
        return subprocess.run(
            ["bash", str(TOOLS / "run.sh")],
            env={**os.environ, **stubbed, "SYNTOPICA_DATA": str(tmp_path), **environment},
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

    return start


def test_a_missing_page_is_opened_in_the_named_profile_and_pinned(run, tmp_path) -> None:
    result = run(tab="closed", ORCA_LIVE="page-new")

    assert result.returncode == 0, result.stderr
    assert "--profile office" in (tmp_path / "created.log").read_text()
    assert (tmp_path / ".brain-chatgpt/office/tab").read_text() == "page-new\n"


def test_a_live_page_is_reused(run, tmp_path) -> None:
    assert run(tab="page-1").returncode == 0
    assert not (tmp_path / "created.log").exists()


def test_without_a_named_profile_nothing_is_opened(run, tmp_path) -> None:
    result = run(CHATGPT_ORCA_PROFILE="")

    assert result.returncode == 78
    assert "CHATGPT_ORCA_PROFILE must name" in result.stderr
    assert not (tmp_path / "created.log").exists()
