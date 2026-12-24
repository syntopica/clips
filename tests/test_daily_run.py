"""Run tools/daily/daily.sh against a fake `clips` and a real git remote."""

import json
import os
import shutil
import subprocess
from pathlib import Path

DAILY = Path(__file__).resolve().parent.parent / "tools" / "daily" / "daily.sh"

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


def daily_run(tmp_path, replies, refuse_first_push=False):
    engine = tmp_path / "engine"
    (engine / "tools" / "daily").mkdir(parents=True)
    (engine / "bin").mkdir()
    shutil.copy(DAILY, engine / "tools" / "daily" / "daily.sh")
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
    # Another session's staged page.
    (data / "page.md").write_text("page\n", encoding="utf-8")
    git(data, "add", "page.md")
    if refuse_first_push:
        hook = data / ".git" / "hooks" / "pre-push"
        hook.write_text('#!/bin/sh\nrm "$0"\nexit 1\n', encoding="utf-8")
        hook.chmod(0o755)
    calls = tmp_path / "calls"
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
