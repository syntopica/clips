"""The daily job in a checkout another session is using."""

import json

import pytest

from tests.daily_run import daily_run
from tests.run_git import run_git
from tests.shared_checkout import advance_origin

NOT_READY = [5, "main differs from origin/main"]
CAPTURE = "archive/clips/pending/new/metadata.json"


@pytest.mark.parametrize("staged", [True, False])
def test_an_edit_to_an_incoming_file_is_not_carried_over_a_pull(tmp_path, staged):
    edited = json.dumps({"clips": {"archive": "archive"}, "browser": {}})

    def prepare(data):
        advance_origin(
            tmp_path,
            lambda clone: (clone / "syntopica.config.json").write_text("{}", encoding="utf-8"),
        )
        (data / "syntopica.config.json").write_text(edited, encoding="utf-8")
        if staged:
            run_git(data, "add", "syntopica.config.json")

    result, _, data = daily_run(tmp_path, [NOT_READY], prepare=prepare)

    assert (data / "syntopica.config.json").read_text(encoding="utf-8") == edited
    assert run_git(data, "stash", "list") == ""
    assert run_git(data, "status", "--porcelain").splitlines()[-1][:2].strip() == "M"
    assert "uncommitted work is on a page origin changed" in result.stdout
    # The captures are safe in a commit; only the push waits.
    assert run_git(data, "show", "--name-only", "--format=", "main") == CAPTURE
    assert result.returncode == 5


def test_captures_are_not_committed_on_another_branch(tmp_path):
    result, _, data = daily_run(
        tmp_path, [NOT_READY], prepare=lambda data: run_git(data, "switch", "-qc", "feature")
    )

    assert "is on feature, expected main" in result.stdout
    assert run_git(data, "log", "--format=%s", "feature") == "start"
    assert result.returncode == 5


def test_captures_are_published_during_the_wait_for_main(tmp_path):
    replies = [[5, "is on feature", "switch -q main"], [0, "CLIP1: published"]]
    result, calls, data = daily_run(
        tmp_path, replies, prepare=lambda data: run_git(data, "switch", "-qc", "feature")
    )

    assert "CLIP1 exit=0 outcome=published" in result.stdout
    assert calls == ["CLIP1", "CLIP1"]
    published = run_git(tmp_path / "origin.git", "show", "--name-only", "--format=", "main")
    assert published == CAPTURE
    assert run_git(data, "log", "--format=%s", "feature") == "start"


def test_a_held_ingest_lock_is_waited_for_and_costs_no_clip(tmp_path):
    result, calls, _ = daily_run(tmp_path, [[3, "lock held by 42"], [0, "CLIP1: published"]])

    assert "CLIP1 waits 0s (1/12): lock held by 42" in result.stdout
    assert "CLIP1 exit=0 outcome=published" in result.stdout
    assert calls == ["CLIP1", "CLIP1"]


def test_a_lock_that_stays_held_stops_the_run(tmp_path):
    result, calls, _ = daily_run(tmp_path, [[3, "lock held by 42"]])

    assert "stop: another run kept the ingest lock: lock held by 42" in result.stdout
    assert result.returncode == 5
    assert len(calls) == 13
