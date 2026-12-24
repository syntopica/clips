"""Fetching a conversation again after it was continued."""

import json
import sys

import pytest

from tests.chatgpt_tools_instance import chatgpt_tools_instance
from tests.chatgpt_tools_load import load

convert = load("convert")


@pytest.fixture
def export(tmp_path, monkeypatch):
    out = chatgpt_tools_instance(tmp_path, monkeypatch)
    downloads = tmp_path / "dl"
    downloads.mkdir()
    monkeypatch.setattr(sys, "argv", ["convert.py", str(downloads)])

    def run(text, updated, title="Talk", listed=None):
        said = {"author": {"role": "user"}, "content": {"parts": [text]}}
        tree = {
            "title": title,
            "create_time": 1.0,
            "update_time": updated,
            "current_node": "n",
            "mapping": {"n": {"id": "n", "parent": None, "message": said}},
        }
        record = {"summary": {"id": "abcdefgh-1", "update_time": listed}, "tree": tree}
        (downloads / "chatgpt-r-part-000.json").write_text(json.dumps({"exported": [record]}))
        assert convert.main() == 0
        return out

    return run


def test_a_continued_conversation_replaces_its_page_under_the_same_name(export) -> None:
    [first] = export("before", 10.0).glob("*.md")
    out = export("after", 20.0, title="Renamed since")

    assert list(out.glob("*.md")) == [first]
    assert "after" in first.read_text()
    [raw] = (out / "raw").glob("*.json")
    assert raw.stem == first.stem
    assert "after" in raw.read_text()


def test_an_older_download_does_not_replace_a_newer_page(export) -> None:
    export("newer", 20.0)
    [page] = export("older", 10.0).glob("*.md")

    assert "newer" in page.read_text()


def test_a_page_is_as_recent_as_the_listing_it_was_fetched_after(export) -> None:
    [page] = export("text", 10.0, listed="1970-01-01T00:01:00Z").glob("*.md")

    assert "updated: 1970-01-01T00:01:00+00:00" in page.read_text()
