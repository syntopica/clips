"""A conversation the service never hands over must not keep the export open."""

import json
import sys

import pytest

from tests.chatgpt_tools_instance import chatgpt_tools_instance
from tests.chatgpt_tools_load import load
from tests.test_chatgpt_tools_convert import part_file, tree

convert = load("convert")
queue_tool = load("queue")


def _queued(out, tmp_path, monkeypatch, capsys):
    index = tmp_path / "index.json"
    index.write_text(json.dumps({"summaries": [{"id": "abcdefgh"}]}), encoding="utf-8")
    monkeypatch.setattr(sys, "argv", ["queue.py", str(index), str(out)])
    capsys.readouterr()
    assert queue_tool.main() == 0
    printed = capsys.readouterr()
    return printed.out, printed.err


@pytest.mark.parametrize(
    ("reason", "runs", "given_up"),
    [
        ("Error: /conversation/abcdefgh -> 404", 1, True),
        ("Error: /conversation/abcdefgh -> retries exhausted on 500", 2, False),
        ("Error: /conversation/abcdefgh -> retries exhausted on 500", 3, True),
        ("Error: /conversation/abcdefgh -> retries exhausted on 429", 5, False),
        ("Error: /conversation/abcdefgh -> 401", 5, False),
    ],
)
def test_the_queue_drops_what_will_never_be_fetched(
    tmp_path, monkeypatch, capsys, reason, runs, given_up
):
    out = chatgpt_tools_instance(tmp_path, monkeypatch)
    downloads = tmp_path / "downloads"
    downloads.mkdir()
    record = {"summary": {"id": "abcdefgh"}, "tree": None, "error": reason}
    for number in range(runs):
        part_file(downloads, f"chatgpt-{number}-part-001.json", [record])
        monkeypatch.setattr(sys, "argv", ["convert.py", str(downloads)])
        assert convert.main() == 2

    queued, printed = _queued(out, tmp_path, monkeypatch, capsys)
    assert (queued == "") is given_up
    assert (f"gave up on abcdefgh: {reason}" in printed) is given_up


def test_a_conversation_that_is_fetched_after_all_is_forgotten(tmp_path, monkeypatch):
    out = chatgpt_tools_instance(tmp_path, monkeypatch)
    downloads = tmp_path / "downloads"
    downloads.mkdir()
    summary = {"id": "abcdefgh"}
    failed = {"summary": summary, "tree": None, "error": "Error: /conversation/abcdefgh -> 404"}
    fetched = {"summary": summary, "tree": tree(("user", "question"))}
    monkeypatch.setattr(sys, "argv", ["convert.py", str(downloads)])
    for number, record in enumerate([failed, fetched]):
        part_file(downloads, f"chatgpt-{number}-part-001.json", [record])
        convert.main()
    assert json.loads((out / "raw" / "unfetchable.json").read_text(encoding="utf-8")) == {}
