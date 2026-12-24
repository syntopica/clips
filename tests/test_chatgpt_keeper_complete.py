"""When the keeper may call the export complete."""

import json
import os
import subprocess
import time

from tests.chatgpt_tools_exported_page import exported_page
from tests.chatgpt_tools_orca import chatgpt_tools_orca
from tests.chatgpt_tools_tools import TOOLS


def _wait_for(log, text) -> str:
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        written = log.read_text() if log.exists() else ""
        if text in written:
            return written
        time.sleep(0.05)
    raise AssertionError(f"{text!r} never appeared in {written!r}")


def _keeper(tmp_path, script="keeper.sh", **environment):
    """A running keeper whose index is older than its start, its log and data."""
    data = tmp_path / "data"
    data.mkdir()
    subprocess.run(["git", "init", "-q", str(data)], check=True)
    (data / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    exported_page(data / "s" / "chatgpt", "one.md", "id-1", "2026-08-20T12:00:00+00:00")
    stubbed, _ = chatgpt_tools_orca(tmp_path)
    caffeinate = tmp_path / "bin" / "caffeinate"
    caffeinate.write_text("#!/bin/sh\n")
    caffeinate.chmod(0o755)
    index = tmp_path / ".brain-chatgpt/office/chatgpt-index.json"
    index.write_text(json.dumps({"summaries": [{"id": "id-1"}]}))
    os.utime(index, (1, 1))
    log = tmp_path / "keeper.log"
    keeper = subprocess.Popen(
        ["bash", str(TOOLS / script)],
        env={
            **os.environ,
            **stubbed,
            "ORCA_LIVE": "none",
            "SYNTOPICA_DATA": str(data),
            "KEEPER_LOG": str(log),
            "KEEPER_INTERVAL": "1",
            "KEEPER_BATCH": "100",
            **environment,
        },
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return keeper, log, data, index


def test_only_an_index_listed_since_the_start_completes_the_export(tmp_path) -> None:
    keeper, log, data, index = _keeper(tmp_path)
    try:
        written = _wait_for(log, "relaunching (resume=0")
        assert "export complete" not in written

        # The page is already committed, so completing the export pushes nothing.
        subprocess.run(["git", "-C", str(data), "add", "."], check=True)
        author = ["-c", "user.name=Test", "-c", "user.email=test@example.com"]
        subprocess.run(
            ["git", "-C", str(data), *author, "commit", "-qm", "seed", "--no-gpg-sign"], check=True
        )
        later = time.time() + 5
        os.utime(index, (later, later))
        _wait_for(log, "export complete; nothing left to fetch")
        assert keeper.wait(timeout=20) == 0
    finally:
        keeper.kill()
        keeper.wait()


def test_a_stopped_keeper_ends_and_frees_only_its_own_lock(tmp_path) -> None:
    keeper, log, _, _ = _keeper(tmp_path)
    try:
        _wait_for(log, "relaunching (resume=0")
        (lock,) = tmp_path.glob("**/pid")
        assert lock.read_text().strip() == str(keeper.pid)
        lock.write_text("1\n")
        keeper.terminate()
        assert keeper.wait(timeout=20) == 143
        assert lock.read_text() == "1\n"
    finally:
        keeper.kill()
        keeper.wait()


def test_an_account_that_never_answers_does_not_hold_up_the_next_one(tmp_path) -> None:
    keeper, log, _, _ = _keeper(
        tmp_path,
        "keep-accounts.sh",
        CHATGPT_ORCA_PROFILES="office second",
        KEEPER_MAX_RELAUNCHES="1",
    )
    try:
        written = _wait_for(log, "keeper started for Orca profile second")
        assert "1 relaunches fetched nothing" in written
        assert keeper.wait(timeout=20) == 0
        created = (tmp_path / "created.log").read_text()
        assert "--profile office" in created
        assert "--profile second" in created
    finally:
        keeper.kill()
        keeper.wait()
