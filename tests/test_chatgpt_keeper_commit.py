"""Exercise the keeper's publication function without starting its browser loop."""

import subprocess

import pytest

from tests.keeper_publish import keeper_publish
from tests.run_git import run_git


@pytest.mark.parametrize(("refuse", "left"), [(False, False), (True, False), (False, True)])
def test_keeper_commit_hook(tmp_path, refuse, left):
    repository = tmp_path / "data"
    repository.mkdir()
    origin = tmp_path / "origin.git"
    subprocess.run(["git", "init", "-q", "--bare", "-b", "main", str(origin)], check=True)
    for arguments in [
        ["init", "-q", "-b", "main"],
        ["config", "user.email", "test@example.com"],
        ["config", "user.name", "Test"],
        ["config", "core.hooksPath", str(repository / ".git" / "hooks")],
        ["remote", "add", "origin", str(origin)],
        # The keeper's first attempt is a bare `git push`, which needs an
        # upstream. A developer's global config usually supplies this; a runner's
        # does not, so the test set it up on the author's machine only and the
        # push silently fell through to the rebase branch on CI.
        ["config", "push.autoSetupRemote", "true"],
    ]:
        subprocess.run(["git", "-C", str(repository), *arguments], check=True)
    sources = repository / "sources" / "chatgpt"
    sources.mkdir(parents=True)
    (sources / "conversation.md").write_text("# Conversation\n", encoding="utf-8")
    hook = repository / ".git" / "hooks" / "commit-msg"
    hook.write_text(
        "#!/bin/sh\n"
        + (
            ""
            if refuse
            else "head -n 1 \"$1\" | grep -Eq '^docs\\(chatgpt\\): export [0-9]+ conversations$' && exit 0\n"
        )
        + "echo 'hook refused [type-empty]' >&2\nexit 1\n",
        encoding="utf-8",
    )
    hook.chmod(0o755)
    # Another session's staged page stays out of the unattended commit.
    (repository / "page.md").write_text("page\n", encoding="utf-8")
    subprocess.run(["git", "-C", str(repository), "add", "page.md"], check=True)
    if refuse:
        # A page staged before the attempt, and changed since, keeps its staged version.
        subprocess.run(["git", "-C", str(repository), "add", "sources"], check=True)
        (sources / "conversation.md").write_text("# Longer conversation\n", encoding="utf-8")
        (sources / "second.md").write_text("# Second\n", encoding="utf-8")
    if left:
        # An earlier run committed the pages and could not push them.
        for arguments in [
            ["add", "sources"],
            ["commit", "-qm", "docs(chatgpt): export 1 conversations", "--", "sources"],
        ]:
            subprocess.run(["git", "-C", str(repository), *arguments], check=True)
    index_before = run_git(repository, "ls-files", "--stage")
    result = keeper_publish(repository, tmp_path / "keeper.log")
    if refuse:
        assert result.returncode == 1
        assert "docs(chatgpt): export 2 conversations" in result.stderr
        assert "hook refused [type-empty]" in result.stderr
        assert "staged but uncommitted" not in result.stderr
        assert result.stderr.strip() in (tmp_path / "keeper.log").read_text()
        assert run_git(repository, "ls-files", "--stage") == index_before
        assert (sources / "conversation.md").read_text(encoding="utf-8") == (
            "# Longer conversation\n"
        )
        assert "committed" not in result.stdout
    else:
        assert result.returncode == 0, result.stderr
        message = subprocess.check_output(
            ["git", "-C", str(origin), "log", "-1", "--format=%s"], text=True
        )
        assert message.strip() == "docs(chatgpt): export 1 conversations"
        assert (
            subprocess.check_output(["git", "-C", str(repository), "status", "--short"], text=True)
            == "A  page.md\n"
        )
