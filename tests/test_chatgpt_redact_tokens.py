"""Chatgpt tools: no credential reaches the pages, the raw trees or the kept parts."""

import json
import sys

from tests.chatgpt_tools_instance import chatgpt_tools_instance
from tests.chatgpt_tools_load import load
from tests.test_chatgpt_tools_convert import tree

convert = load("convert")
redact_tokens = load("redact_tokens").redact_tokens
TOKEN = "eup1." + "Ab3" * 14


def test_no_token_is_left_in_anything_the_converter_writes(tmp_path, monkeypatch):
    sources = chatgpt_tools_instance(tmp_path, monkeypatch)
    call = json.dumps({"input": json.dumps({"completion_token": TOKEN, "file_id": "file_1"})})
    talk = tree(("user", call), ("assistant", f"Authorization: Bearer {TOKEN}"))
    record = {"summary": {"id": "c-1", "title": "Talk"}, "tree": talk}
    downloads = tmp_path / "downloads"
    downloads.mkdir()
    (downloads / "chatgpt-run-part-000.json").write_text(json.dumps({"exported": [record]}))
    monkeypatch.setattr(sys, "argv", ["convert.py", str(downloads)])

    assert convert.main() == 0

    written = [p for root in (sources, downloads) for p in root.rglob("*") if p.is_file()]
    assert {p.suffix for p in written} == {".md", ".json"}
    assert all(TOKEN not in p.read_text(encoding="utf-8") for p in written)
    assert any("file_1" in p.read_text(encoding="utf-8") for p in written)


def test_code_and_counts_that_only_name_a_token_are_kept():
    text = json.dumps({"parts": ['token = headers.get("x")'], "max_token": "4096", "token": "abc"})
    assert redact_tokens(text) == text
