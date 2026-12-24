"""Keep fixtures out of the repository a git hook runs for."""

import os

import pytest


@pytest.fixture(autouse=True, scope="session")
def without_hook_git_variables() -> None:
    """Drop what git exports to a hook and what outranks `git -C`.

    The Python side of `src/testing/drop-hook-git-variables.ts`: with GIT_DIR
    inherited from a push, a fixture's `git init` and `git commit` land in the
    repository being pushed.
    """
    for name in ("GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE", "GIT_COMMON_DIR", "GIT_PREFIX"):
        os.environ.pop(name, None)
