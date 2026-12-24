"""Sessions convert: a codex log that repeats the session it was started from."""

import json

from tests.sessions_convert_convert import convert
from tests.sessions_convert_instance import sessions_convert_instance

__all__ = ["convert"]

PARENT = "0198cafe-0000-7000-8000-00000000aaaa"
CHILD = "0198cafe-0000-7000-8000-00000000bbbb"


def _meta(session, cwd):
    payload = {"id": session, "timestamp": "2026-09-08T09:00:00Z", "cwd": cwd}
    return {"type": "session_meta", "payload": payload}


def _said(text):
    content = [{"type": "input_text", "text": text}]
    return {
        "type": "response_item",
        "timestamp": "2026-09-08T09:01:00Z",
        "payload": {"type": "message", "role": "user", "content": content},
    }


def test_a_subagent_does_not_take_the_page_of_its_parent(convert, tmp_path, monkeypatch) -> None:
    out = sessions_convert_instance(tmp_path, monkeypatch)
    logs = {
        "rollout-1-parent": [_meta(PARENT, "/repo"), _said("the ask"), _said("only the parent")],
        "rollout-2-child": [
            _meta(CHILD, "/child"),
            _meta(PARENT, "/repo"),
            _said("the ask"),
            _said("only the subagent"),
        ],
    }
    root = tmp_path / "codex"
    root.mkdir()
    for name, lines in logs.items():
        (root / f"{name}.jsonl").write_text("".join(json.dumps(line) + "\n" for line in lines))
    monkeypatch.setattr(convert, "CODEX_ROOT", root)

    assert convert.convert_codex() == (2, 0)

    parent, child = sorted((out / "codex").glob("*.md"))
    assert f"session_id: {PARENT}\n" in parent.read_text()
    assert "only the parent" in parent.read_text()
    assert f"session_id: {CHILD}\ncwd" not in parent.read_text()
    assert f"session_id: {CHILD}\n" in child.read_text()
    assert "cwd: /child\n" in child.read_text()
    assert "only the subagent" in child.read_text()


def test_an_old_page_under_the_parents_id_is_named_and_kept(
    convert, tmp_path, monkeypatch, capsys
) -> None:
    out = sessions_convert_instance(tmp_path, monkeypatch)
    root = tmp_path / "codex"
    root.mkdir()
    lines = [_meta(PARENT, "/repo"), _said("the ask")]
    (root / "rollout-1-parent.jsonl").write_text("".join(json.dumps(x) + "\n" for x in lines))
    stale = out / "codex" / "2026-09-08-what-the-subagent-did-0000aaaa.md"
    stale.parent.mkdir(parents=True)
    stale.write_text(f"---\nsession_id: {PARENT}\n---\n\nonly the subagent\n")
    monkeypatch.setattr(convert, "CODEX_ROOT", root)

    assert convert.convert_codex() == (1, 0)

    assert "only the subagent" in stale.read_text()
    assert f"{stale.name}: an older page of the session in" in capsys.readouterr().err
