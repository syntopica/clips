"""The keeper leaves alone what another session has in progress in the checkout."""

import subprocess

import pytest

from tests.keeper_publish import keeper_publish
from tests.run_git import run_git
from tests.shared_checkout import advance_origin, shared_checkout

EXPORT = "docs(chatgpt): export 1 conversations"


def _write(name, text):
    return lambda clone: (clone / name).write_text(text, encoding="utf-8")


def _publish(tmp_path, data, then=""):
    log = tmp_path / "keeper.log"
    result = keeper_publish(data, log, then)
    assert result.returncode == 0, result.stderr
    return result.stdout, log.read_text(encoding="utf-8")


def _subjects(repository, revision="main"):
    return run_git(repository, "log", "--format=%s", revision).splitlines()


@pytest.mark.parametrize("operation", ["rebase", "merge", "cherry-pick"])
def test_an_operation_of_another_session_keeps_its_resolution(tmp_path, operation):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    (data / "page.md").write_text("ours\n", encoding="utf-8")
    run_git(data, "commit", "-qam", "ours")
    run_git(data, "fetch", "-q")
    stopped = subprocess.run(
        ["git", "-C", str(data), operation, "origin/main"], capture_output=True, check=False
    )
    assert stopped.returncode == 1
    (data / "page.md").write_text("resolved by hand\n", encoding="utf-8")
    run_git(data, "add", "page.md")
    before = run_git(data, "status", "--porcelain"), run_git(data, "rev-parse", "HEAD")

    _, log = _publish(tmp_path, data)

    assert (data / "page.md").read_text(encoding="utf-8") == "resolved by hand\n"
    after = run_git(data, "status", "--porcelain"), run_git(data, "rev-parse", "HEAD")
    assert after == before
    assert f"{operation} is in progress" in log


def test_another_branch_gets_no_export_and_is_not_rebased(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("other.md", "theirs\n"))
    run_git(data, "switch", "-qc", "feature")
    run_git(data, "commit", "-q", "--allow-empty", "-m", "feature work")
    head = run_git(data, "rev-parse", "HEAD")

    waiting, log = _publish(tmp_path, data, then="unpublished")

    assert run_git(data, "rev-parse", "HEAD") == head
    assert run_git(data, "status", "--porcelain") == "?? sources/"
    assert "is on feature, expected main" in log
    assert waiting.strip() == "1"

    run_git(data, "switch", "-q", "main")
    waiting, _ = _publish(tmp_path, data, then="unpublished")
    assert _subjects(tmp_path / "origin.git")[0] == EXPORT
    assert waiting.strip() == "0"


@pytest.mark.parametrize("staged", [True, False])
def test_an_edit_to_an_incoming_page_is_not_carried_over_a_rebase(tmp_path, staged):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    (data / "page.md").write_text("in flight\n", encoding="utf-8")
    if staged:
        run_git(data, "add", "page.md")
    before = run_git(data, "status", "--porcelain", "page.md")

    _, log = _publish(tmp_path, data)

    assert (data / "page.md").read_text(encoding="utf-8") == "in flight\n"
    assert run_git(data, "status", "--porcelain") == before
    assert run_git(data, "stash", "list") == ""
    assert _subjects(data)[0] == EXPORT
    assert "uncommitted work" in log


def test_an_edit_to_a_page_origin_renamed_is_not_carried_over_a_rebase(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, lambda clone: (clone / "page.md").rename(clone / "renamed.md"))
    (data / "page.md").write_text("in flight\n", encoding="utf-8")

    _publish(tmp_path, data)

    assert (data / "page.md").read_text(encoding="utf-8") == "in flight\n"
    assert run_git(data, "status", "--porcelain") == "M page.md"
    assert run_git(data, "stash", "list") == ""


def test_a_new_file_in_a_directory_origin_renamed_is_carried_over_whole(tmp_path):
    data = shared_checkout(tmp_path)
    (data / "topics").mkdir()
    (data / "page.md").rename(data / "topics" / "page.md")
    run_git(data, "add", "page.md", "topics")
    run_git(data, "commit", "-qm", "topics")
    run_git(data, "push", "-q", "origin", "main")
    advance_origin(tmp_path, lambda clone: (clone / "topics").rename(clone / "subjects"))
    (data / "topics" / "new.md").write_text("new\n", encoding="utf-8")
    run_git(data, "add", "topics/new.md")

    _, log = _publish(tmp_path, data)

    assert run_git(data, "status", "--porcelain") == "A  topics/new.md"
    assert run_git(data, "stash", "list") == ""
    assert log.splitlines()[-1].endswith(" pushed")


def test_staged_work_a_stash_would_unstage_stays_staged(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    (data / "other.md").write_text("staged\n", encoding="utf-8")
    run_git(data, "add", "other.md")
    (data / "other.md").write_text("staged\nand more\n", encoding="utf-8")

    _publish(tmp_path, data)

    assert run_git(data, "show", ":other.md") == "staged"
    assert (data / "other.md").read_text(encoding="utf-8") == "staged\nand more\n"


def test_an_unrelated_edit_and_new_file_do_not_hold_up_the_push(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    (data / "other.md").write_text("in flight\n", encoding="utf-8")
    (data / "new.md").write_text("new\n", encoding="utf-8")
    run_git(data, "add", "new.md")

    _publish(tmp_path, data)

    assert _subjects(tmp_path / "origin.git") == [EXPORT, "incoming", "start"]
    assert (data / "other.md").read_text(encoding="utf-8") == "in flight\n"
    assert run_git(data, "status", "--porcelain").splitlines() == ["A  new.md", " M other.md"]


def test_a_rebase_that_conflicts_is_undone(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    (data / "page.md").write_text("ours\n", encoding="utf-8")
    run_git(data, "commit", "-qam", "ours")
    (data / "other.md").write_text("in flight\n", encoding="utf-8")

    _, log = _publish(tmp_path, data)

    assert run_git(data, "branch", "--show-current") == "main"
    assert _subjects(data) == [EXPORT, "ours", "start"]
    assert (data / "other.md").read_text(encoding="utf-8") == "in flight\n"
    assert run_git(data, "stash", "list") == ""
    assert log.splitlines()[-1].endswith(
        " not pushed: a local commit conflicts with origin; the rebase was undone; "
        "the commits stay local, will retry"
    )


def test_a_checkout_another_session_moves_during_the_fetch_is_left_alone(tmp_path):
    data = shared_checkout(tmp_path)
    advance_origin(tmp_path, _write("page.md", "theirs\n"))
    fetch = tmp_path / "upload-pack"
    fetch.write_text(
        f'#!/bin/sh\nenv -u GIT_DIR git -C "{data}" switch -qc feature\nexec git-upload-pack "$@"\n',
        encoding="utf-8",
    )
    fetch.chmod(0o755)
    run_git(data, "config", "remote.origin.uploadpack", str(fetch))

    _, log = _publish(tmp_path, data)

    assert run_git(data, "branch", "--show-current") == "feature"
    assert _subjects(data, "feature") == [EXPORT, "start"]
    assert "is on feature, expected main" in log
