"""A conversation continued after its triage is triaged again."""

import sys

import pytest

from tests.chatgpt_tools_load import load
from tests.chatgpt_tools_read_index import read_index
from tests.chatgpt_tools_write_index import write_index

triage = load("triage")


def _page(directory, name, updated):
    (directory / name).write_text(
        f'---\ntitle: "T"\nconversation_id: c-{name}\nupdated: {updated}\n---\n\nbody\n',
        encoding="utf-8",
    )


@pytest.fixture
def sweep(tmp_path, monkeypatch):
    source = tmp_path / "sources" / "chatgpt"
    source.mkdir(parents=True)
    (tmp_path / "projects").mkdir()

    def run(value="low"):
        seen: list[str] = []

        def answer(prompt, schema):
            names = [line[10:] for line in prompt.splitlines() if line.startswith("=== file: ")]
            seen.extend(names)
            item = {"topics": ["t"], "project": "", "value": value, "summary": "s"}
            return {"items": [{"file": name, **item} for name in names]}

        monkeypatch.setattr(triage, "run_agy", answer)
        monkeypatch.setattr(sys, "argv", ["triage.py", str(source), "--workers", "1"])
        assert triage.main() == 0
        return seen

    return source, run


def test_a_continued_conversation_replaces_its_verdict(sweep) -> None:
    source, run = sweep
    _page(source, "a.md", "2026-08-01T10:00:00+00:00")
    _page(source, "b.md", "2026-08-01T10:00:00+00:00")
    assert run() == ["a.md", "b.md"]
    assert run() == []

    _page(source, "a.md", "2026-08-03T10:00:00+00:00")
    assert run(value="high") == ["a.md"]
    records = read_index(source / "index.jsonl")
    assert {record["file"]: record["value"] for record in records} == {
        "a.md": "high",
        "b.md": "low",
    }
    assert len(records) == 2
    assert run() == []


def test_where_the_earlier_findings_went_is_kept(sweep) -> None:
    source, run = sweep
    _page(source, "a.md", "2026-08-03T10:00:00+00:00")
    write_index(
        source,
        {
            "file": "a.md",
            "updated": "2026-08-01T10:00:00+00:00",
            "status": "routed",
            "route": "topics/a.md",
        },
    )

    assert run() == ["a.md"]
    [record] = read_index(source / "index.jsonl")
    assert (record["status"], record["route"]) == ("triaged", "topics/a.md")


def test_a_record_without_the_time_of_its_page_goes_by_the_time_of_the_triage(sweep) -> None:
    source, run = sweep
    _page(source, "before.md", "2026-08-01T10:00:00+00:00")
    _page(source, "after.md", "2026-08-03T10:00:00+00:00")
    _page(source, "unknown.md", "2026-08-03T10:00:00+00:00")
    triaged = {"triaged_at": "2026-08-02T10:00:00+00:00"}
    write_index(
        source,
        {"file": "before.md", **triaged},
        {"file": "after.md", **triaged},
        {"file": "unknown.md"},
    )

    assert run() == ["after.md"]
