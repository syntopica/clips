"""When the keeper may call the export complete."""

import json
import os
import subprocess
import time

from tests.chatgpt_tools_exported_page import exported_page
from tests.chatgpt_tools_tools import TOOLS


def _wait_for(log, text) -> str:
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        written = log.read_text() if log.exists() else ""
        if text in written:
            return written
        time.sleep(0.05)
    raise AssertionError(f"{text!r} never appeared in {written!r}")


def _keeper(tmp_path, page="https://chatgpt.com/"):
    """A running keeper whose index is older than its start, its log and data."""
    data = tmp_path / "data"
    data.mkdir()
    subprocess.run(["git", "init", "-q", str(data)], check=True)
    (data / "syntopica.config.json").write_text('{"brain": {"sources": "s"}}')
    exported_page(data / "s" / "chatgpt", "one.md", "id-1", "2026-08-20T12:00:00+00:00")
    for name in ("chrome-cli", "caffeinate", "open"):
        stub = tmp_path / "bin" / name
        stub.parent.mkdir(exist_ok=True)
        stub.write_text(f"#!/bin/sh\necho 'Url: {page}'\n")
        stub.chmod(0o755)
    (tmp_path / "tab").write_text("7")
    index = tmp_path / "chatgpt-index.json"
    index.write_text(json.dumps({"summaries": [{"id": "id-1"}]}))
    os.utime(index, (1, 1))
    log = tmp_path / "keeper.log"
    keeper = subprocess.Popen(
        ["bash", str(TOOLS / "keeper.sh")],
        env={
            **os.environ,
            "HOME": str(tmp_path),
            "TMPDIR": str(tmp_path),
            "PATH": f"{tmp_path / 'bin'}{os.pathsep}{os.environ['PATH']}",
            "SYNTOPICA_DATA": str(data),
            "CHATGPT_INDEX": str(index),
            "CHATGPT_TAB_FILE": str(tmp_path / "tab"),
            "KEEPER_LOG": str(log),
            "KEEPER_INTERVAL": "1",
            "KEEPER_BATCH": "100",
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


def test_a_keeper_without_a_tab_opens_chrome_only_once_a_day(tmp_path) -> None:
    (tmp_path / ".brain-chatgpt-opened").write_text("")
    keeper, log, _, _ = _keeper(tmp_path, page="https://example.com/")
    try:
        written = _wait_for(log, "stopping until the next start")
        assert "may not open Chrome" in written
        assert keeper.wait(timeout=20) == 0
    finally:
        keeper.kill()
        keeper.wait()
