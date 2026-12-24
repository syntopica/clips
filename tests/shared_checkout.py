"""A data checkout two sessions share, one commit behind its origin."""

import subprocess

from tests.run_git import run_git


def advance_origin(tmp_path, change):
    """Push what `change(clone)` does to a fresh clone of the origin."""
    other = tmp_path / "other"
    subprocess.run(["git", "clone", "-q", str(tmp_path / "origin.git"), str(other)], check=True)
    change(other)
    run_git(other, "add", "-A")
    author = ("-c", "user.name=Test", "-c", "user.email=test@example.com")
    run_git(other, *author, "commit", "-qm", "incoming")
    run_git(other, "push", "-q", "origin", "main")


def shared_checkout(tmp_path):
    """`data` with two tracked pages and an exported conversation not committed."""
    origin = tmp_path / "origin.git"
    subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(origin)], check=True)
    data = tmp_path / "data"
    subprocess.run(["git", "init", "-q", "-b", "main", str(data)], check=True)
    for name, value in (
        ("user.email", "test@example.com"),
        ("user.name", "Test"),
        ("core.hooksPath", str(data / ".git" / "hooks")),
    ):
        run_git(data, "config", name, value)
    lines = "".join(f"line {number}\n" for number in range(20))
    for name in ("page.md", "other.md"):
        (data / name).write_text(lines, encoding="utf-8")
    run_git(data, "add", ".")
    run_git(data, "commit", "-qm", "start")
    run_git(data, "remote", "add", "origin", str(origin))
    run_git(data, "push", "-q", "-u", "origin", "main")
    sources = data / "sources" / "chatgpt"
    sources.mkdir(parents=True)
    (sources / "conversation.md").write_text("# Conversation\n", encoding="utf-8")
    return data
