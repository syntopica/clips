"""Run tools/daily/daily.sh against a fake `clips` and a real git remote."""

import json
import os
import shutil
import subprocess
from pathlib import Path

from tests.run_git import run_git as git

ROOT = Path(__file__).resolve().parent.parent
DAILY = ROOT / "tools" / "daily"

# Promotion writes one capture. Ingest answers with the next scripted reply and
# repeats the last one, so a test decides when the repositories line up. A third
# element is a git command another session runs in the checkout meanwhile.
FAKE_CLIPS = """
const { execSync } = require('node:child_process')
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
  const [code, text, gitCommand] = replies[Math.min(made, replies.length) - 1]
  console.log(text)
  if (gitCommand) execSync('git ' + gitCommand)
  process.exitCode = code
}
"""


def daily_run(tmp_path, replies, refuse_first_push=False, prepare=None):
    engine = tmp_path / "engine"
    (engine / "tools" / "daily").mkdir(parents=True)
    (engine / "bin").mkdir()
    for script in ("daily.sh", "pending_clip_ids.py"):
        shutil.copy(DAILY / script, engine / "tools" / "daily" / script)
    for directory in ("src", "schema", "tools/lib"):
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
