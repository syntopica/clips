"""Run tools/daily/daily.sh against a fake `clips` and a real git remote."""

import json
import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAILY = ROOT / "tools" / "daily"

# Promotion writes one capture. Ingest answers with the next scripted reply and
# repeats the last one, so a test decides when the repositories line up.
FAKE_CLIPS = """
const { appendFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs')
const args = process.argv.slice(2)
if (args.includes('--promote')) {
  mkdirSync('archive/clips/pending/new', { recursive: true })
  writeFileSync('archive/clips/pending/new/metadata.json',
    JSON.stringify({ clip_id: 'CLIP1', clipped_at: '2026-01-01' }))
}
if (args[0] === 'ingest') {
  const calls = process.env.FAKE_CALLS
  appendFileSync(calls, args.at(-1) + '\\n')
  const replies = JSON.parse(process.env.FAKE_REPLIES)
  const made = readFileSync(calls, 'utf8').trim().split('\\n').length
  const [code, text] = replies[Math.min(made, replies.length) - 1]
  console.log(text)
  process.exitCode = code
}
"""


def git(repository, *arguments):
    done = subprocess.run(
        ["git", "-C", str(repository), *arguments],
        check=True,
        capture_output=True,
        text=True,
    )
    return done.stdout.strip()


def daily_run(tmp_path, replies, refuse_first_push=False, prepare=None):
    engine = tmp_path / "engine"
    (engine / "tools" / "daily").mkdir(parents=True)
    (engine / "bin").mkdir()
    for script in ("daily.sh", "pending_clip_ids.py"):
        shutil.copy(DAILY / script, engine / "tools" / "daily" / script)
    for directory in ("src", "schema"):
        (engine / directory).symlink_to(ROOT / directory)
    (engine / "bin" / "clips").write_text(FAKE_CLIPS, encoding="utf-8")
    origin = tmp_path / "origin.git"
    subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(origin)], check=True)
    data = tmp_path / "data"
    subprocess.run(["git", "clone", "-q", str(origin), str(data)], check=True, capture_output=True)
    git(data, "config", "user.email", "test@example.com")
    git(data, "config", "user.name", "Test")
    git(data, "config", "core.hooksPath", str(data / ".git" / "hooks"))
    git(data, "checkout", "-q", "-B", "main")
    config = json.dumps({"clips": {"archive": "archive"}})
    (data / "syntopica.config.json").write_text(config, encoding="utf-8")
    git(data, "add", ".")
    git(data, "commit", "-q", "-m", "start")
    git(data, "push", "-q", "-u", "origin", "main")
    (data / "archive").mkdir()
    # Another session's staged page.
    (data / "page.md").write_text("page\n", encoding="utf-8")
    git(data, "add", "page.md")
    if refuse_first_push:
        hook = data / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\nrm "$0"\nexit 1\n', encoding="utf-8")
        hook.chmod(0o755)
    if prepare is not None:
        prepare(data)
    calls = tmp_path / "calls"
    calls.touch()
    result = subprocess.run(
        ["bash", str(engine / "tools" / "daily" / "daily.sh")],
        env={
            **os.environ,
            "SYNTOPICA_DATA": str(data),
            "CLIPS_DAILY_WAIT": "0",
            "FAKE_CALLS": str(calls),
            "FAKE_REPLIES": json.dumps(replies),
        },
        capture_output=True,
        check=False,
        text=True,
        timeout=60,
    )
    return result, calls.read_text(encoding="utf-8").split(), data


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
