"""Where the tests look for the checkout that ships the configuration reader."""

from pathlib import Path

import pytest

from tests.brain_engine_path import READER, brain_engine_path


def _engine(path: Path) -> Path:
    (path / READER).parent.mkdir(parents=True)
    (path / READER).touch()
    return path


def test_a_worktree_with_no_sibling_is_told_where_the_engine_is(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    engine = _engine(tmp_path / "main" / "brain")
    worktree = tmp_path / "cache" / "worktree"
    worktree.mkdir(parents=True)
    monkeypatch.delenv("BRAIN_ENGINE_ROOT", raising=False)
    assert brain_engine_path(worktree) is None

    monkeypatch.setenv("BRAIN_ENGINE_ROOT", str(engine))
    assert brain_engine_path(worktree) == engine


def test_a_named_directory_without_the_reader_leaves_the_sibling(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    sibling = _engine(tmp_path / "brain")
    monkeypatch.setenv("BRAIN_ENGINE_ROOT", str(tmp_path / "nowhere"))

    assert brain_engine_path(tmp_path / "clips") == sibling
