"""What the daily job does with captures, clips and refusals."""

import json
import subprocess

from tests.daily_run import daily_run
from tests.run_git import run_git as git


def test_waits_for_the_repository_and_retries_its_own_push(tmp_path):
    replies = [[5, "main differs from origin/main"], [0, "CLIP1: published"]]
    result, calls, data = daily_run(tmp_path, replies, refuse_first_push=True)
    assert "the push of the new clips was refused" in result.stdout
    assert "CLIP1 waits 0s (1/12): main differs from origin/main" in result.stdout
    assert "CLIP1 exit=0 outcome=published" in result.stdout
    assert "done: 1 clips attempted" in result.stdout
    assert calls == ["CLIP1", "CLIP1"]
    assert git(data, "rev-parse", "main") == git(data, "rev-parse", "origin/main")
    committed = git(data, "show", "--name-only", "--format=", "main").split()
    assert committed == ["archive/clips/pending/new/metadata.json"]


def test_stops_when_the_repository_stays_out_of_step(tmp_path):
    result, calls, _ = daily_run(tmp_path, [[5, "main differs from origin/main"]])
    assert result.returncode == 5
    assert "stop: a repository stayed out of step with its origin: main differs" in result.stdout
    assert len(calls) == 13


def test_logs_why_a_clip_without_an_outcome_failed(tmp_path):
    result, _, _ = daily_run(tmp_path, [[1, "something broke\n"]])
    assert "CLIP1 exit=1 outcome=none" in result.stdout
    assert "CLIP1 reason: something broke" in result.stdout


def waiting_clip(archive, name, text=None):
    path = archive / "clips" / "pending" / name / "metadata.json"
    path.parent.mkdir(parents=True)
    path.write_text(text or json.dumps({"clip_id": name, "clipped_at": "2025"}), encoding="utf-8")


def test_publishes_what_earlier_runs_left_committed_or_staged(tmp_path):
    def prepare(data):
        waiting_clip(data / "archive", "OLD1")
        git(data, "add", "archive/clips/pending/OLD1")
        git(data, "commit", "-qm", "unpushed", "--", "archive")
        waiting_clip(data / "archive", "STAGED \u00e9")
        git(data, "add", "archive")

    _, calls, data = daily_run(tmp_path, [[0, "published"]], prepare=prepare)
    assert git(data, "rev-parse", "main") == git(data, "rev-parse", "origin/main")
    assert git(data, "diff", "--cached", "--name-only") == "page.md"
    assert "OLD1" in calls


def test_commits_the_captures_in_the_repository_the_archive_is(tmp_path):
    origin = tmp_path / "archive.git"

    def prepare(data):
        subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(origin)], check=True)
        archive = data / "archive"
        subprocess.run(["git", "init", "-q", "-b", "main", str(archive)], check=True)
        git(archive, "config", "user.email", "test@example.com")
        git(archive, "config", "user.name", "Test")
        git(archive, "commit", "-q", "--allow-empty", "-m", "start")
        git(archive, "remote", "add", "origin", str(origin))
        git(archive, "push", "-q", "-u", "origin", "main")

    result, _, data = daily_run(tmp_path, [[0, "published"]], prepare=prepare)
    assert "committed 1 new clips" in result.stdout
    assert git(origin, "show", "--name-only", "--format=", "main") == (
        "clips/pending/new/metadata.json"
    )
    assert git(data, "log", "--format=%s") == "start"


def test_a_damaged_clip_is_named_and_the_others_go_on(tmp_path):
    result, calls, _ = daily_run(
        tmp_path,
        [[0, "published"]],
        prepare=lambda data: waiting_clip(data / "archive", "BROKEN", "{"),
    )
    assert "BROKEN/metadata.json" in result.stderr
    assert calls == ["CLIP1"]


def test_takes_the_archive_from_the_local_configuration(tmp_path):
    def prepare(data):
        (data / "syntopica.config.json").write_text("{}", encoding="utf-8")
        local = json.dumps({"clips": {"archive": "archive"}})
        (data / "syntopica.local.json").write_text(local, encoding="utf-8")

    _, calls, _ = daily_run(tmp_path, [[0, "published"]], prepare=prepare)
    assert calls == ["CLIP1"]


def test_a_conflicting_pull_is_undone_and_keeps_uncommitted_edits(tmp_path):
    def prepare(data):
        git(data, "commit", "-qm", "page")
        git(data, "push", "-q")
        other = tmp_path / "other"
        subprocess.run(["git", "clone", "-q", str(tmp_path / "origin.git"), str(other)], check=True)
        for repository, text in ((other, "theirs\n"), (data, "ours\n")):
            (repository / "page.md").write_text(text, encoding="utf-8")
            author = ("-c", "user.name=Test", "-c", "user.email=test@example.com")
            git(repository, *author, "commit", "-qam", text)
        git(other, "push", "-q")
        (data / "syntopica.config.json").write_text(
            json.dumps({"clips": {"archive": "archive"}, "browser": {}}), encoding="utf-8"
        )

    result, _, data = daily_run(tmp_path, [[0, "published"]], prepare=prepare)
    assert "a local commit conflicts with origin; the rebase was undone" in result.stdout
    assert git(data, "branch", "--show-current") == "main"
    assert '"browser"' in (data / "syntopica.config.json").read_text(encoding="utf-8")
    assert git(data, "stash", "list") == ""
