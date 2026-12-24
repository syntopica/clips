"""Chatgpt tools: purge queue."""

import json
import sys
from pathlib import Path

import pytest

from tests.chatgpt_tools_exported_page import exported_page
from tests.chatgpt_tools_load import load

purge_queue = load("purge_queue")


VALID_ID = "0123abcd-4567-89ab-cdef-0123456789ab"


UPDATED = "2026-08-20T12:00:00+00:00"


TREE = json.dumps({"update_time": 1787227200.0, "mapping": {"root": {}}})


OTHER_ID = "fedcba98-7654-3210-fedc-ba9876543210"


def paired(out: Path, stem: str, conversation_id: str, raw: str | None = TREE) -> None:
    """A rendered page and, unless `raw` is None, its raw JSON twin."""
    exported_page(out, f"{stem}.md", conversation_id, UPDATED)
    if raw is not None:
        (out / "raw").mkdir(exist_ok=True)
        (out / "raw" / f"{stem}.json").write_text(raw, encoding="utf-8")


def test_purge_queue_emits_only_ids_backed_by_a_readable_raw_json(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    paired(out, "good", VALID_ID)
    paired(out, "noraw", OTHER_ID, raw=None)
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 0
    captured = capsys.readouterr()
    assert json.loads(captured.out) == [{"id": VALID_ID, "updated": 1787227200.0}]
    assert "withheld noraw.md: no raw json" in captured.err
    assert "1 deletable, 1 withheld" in captured.err


@pytest.mark.parametrize(
    ("stem", "conversation_id", "raw", "reason"),
    [
        ("badid", "not-a-uuid", TREE, "no usable conversation_id"),
        ("emptyraw", OTHER_ID, "", "no raw json"),
        ("brokenraw", OTHER_ID, "{not json", "raw json unreadable"),
        ("undatedraw", OTHER_ID, '{"mapping": {"a": {}}}', "not hold a whole conversation"),
        ("hollowraw", OTHER_ID, '{"update_time": 1, "mapping": {}}', "not hold a whole"),
        ("listraw", OTHER_ID, "[]", "not hold a whole conversation"),
    ],
)
def test_purge_queue_withholds_anything_not_provably_backed_up(
    tmp_path, monkeypatch, capsys, stem, conversation_id, raw, reason
):
    out = tmp_path / "chatgpt"
    paired(out, stem, conversation_id, raw=raw)
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 0
    captured = capsys.readouterr()
    assert captured.out == ""
    assert reason in captured.err


def test_purge_queue_withholds_a_copy_of_unknown_age(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    paired(out, "undated", VALID_ID)
    exported_page(out, "undated.md", VALID_ID)
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 0
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "withheld undated.md: no update time" in captured.err


def test_purge_queue_gives_a_page_the_age_of_an_older_tree(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    older = json.dumps({"update_time": 1787000000.5, "mapping": {"root": {}}})
    paired(out, "ahead", VALID_ID, raw=older)
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 0
    assert json.loads(capsys.readouterr().out) == [{"id": VALID_ID, "updated": 1787000000.5}]


def test_purge_queue_refuses_the_whole_run_on_duplicate_ids(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    paired(out, "one", VALID_ID)
    paired(out, "two", VALID_ID)
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 1
    captured = capsys.readouterr()
    assert captured.out == ""
    assert "duplicate ids in the export - refusing" in captured.err


def test_purge_queue_reads_a_page_containing_nul_bytes(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    out.mkdir(parents=True)
    (out / "nul.md").write_text(
        f"---\nconversation_id: {VALID_ID}\nupdated: {UPDATED}\n---\n\ninvoice \x00 number\n",
        encoding="utf-8",
    )
    (out / "raw").mkdir()
    (out / "raw" / "nul.json").write_text(TREE, encoding="utf-8")
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out)])

    assert purge_queue.main() == 0
    assert [entry["id"] for entry in json.loads(capsys.readouterr().out)] == [VALID_ID]


def test_purge_queue_slices_the_ids(tmp_path, monkeypatch, capsys):
    out = tmp_path / "chatgpt"
    for n in range(3):
        paired(out, f"p{n}", f"0123abcd-4567-89ab-cdef-01234567890{n}")
    monkeypatch.setattr(sys, "argv", ["purge_queue.py", str(out), "2"])

    assert purge_queue.main() == 0
    lines = capsys.readouterr().out.splitlines()
    assert [len(json.loads(line)) for line in lines] == [2, 1]


def test_purge_queue_refuses_without_a_source_directory(monkeypatch, capsys):
    monkeypatch.setattr(sys, "argv", ["purge_queue.py"])
    assert purge_queue.main() == 1
    assert "usage: purge_queue.py" in capsys.readouterr().err
