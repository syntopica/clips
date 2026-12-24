"""A session continued on another day keeps its one page."""

import os
from pathlib import Path
from types import ModuleType

import pytest

from tests.sessions_convert_convert import convert
from tests.sessions_convert_instance import sessions_convert_instance
from tests.test_sessions_convert_antigravity import _antigravity_db, _step_payload

__all__ = ["convert"]

DAY = 86400
AUGUST_1 = 1785542400


@pytest.fixture
def session(convert: ModuleType, tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    out = sessions_convert_instance(tmp_path, monkeypatch) / "antigravity"
    root = tmp_path / "conversations"
    root.mkdir()
    monkeypatch.setattr(convert, "ANTIGRAVITY_ROOT", root)
    database = root / "aaaaaaaa-1111-2222-3333-44445555abcd.db"

    def save(day: int, *texts: str) -> Path:
        database.unlink(missing_ok=True)
        _antigravity_db(
            database, [(n, 14, _step_payload(19, 2, text)) for n, text in enumerate(texts)]
        )
        os.utime(database, (AUGUST_1 + day * DAY,) * 2)
        assert convert.convert_antigravity() == (1, 0)
        return out

    return save


def test_a_session_changed_on_two_days_leaves_one_page(session) -> None:
    [first] = session(0, "question").glob("*.md")
    [page] = session(1, "question", "another day").glob("*.md")

    assert page == first
    text = page.read_text()
    assert "another day" in text
    assert "created: 2026-08-01T00:00:00+00:00\nupdated: 2026-08-02T00:00:00+00:00\n" in text


def test_a_session_that_lost_messages_does_not_replace_its_longer_page(session) -> None:
    session(0, "question", "only on the first page")
    first, second = sorted(session(1, "question").glob("*.md"))

    assert "only on the first page" in first.read_text()
    assert "only on the first page" not in second.read_text()
