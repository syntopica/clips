"""Bulk screening: which clips an outside model may see, and what a failed call leaves."""

import subprocess
from pathlib import Path
from types import SimpleNamespace

import pytest

from tests.capture_modules import load_capture_module, write_clip


def _clip(repo: Path, name: str, **metadata: object) -> None:
    defaults: dict[str, object] = {
        "clip_id": name.upper(),
        "title": f"Title of {name}",
        "url": f"https://example.com/{name}",
        "site": "example.com",
        "sensitivity": "public",
        "tags": [],
    }
    write_clip(repo, f"clips/pending/{name}", defaults | metadata, {"index.md": f"Text of {name}."})


def _screen(monkeypatch, repo: Path, ledger: Path, answer, *options: str) -> int:
    module = load_capture_module("screen_pending")
    config = SimpleNamespace(ledger=ledger, screening_scope="agents")
    monkeypatch.setattr(module, "engine_config", lambda: config)
    monkeypatch.setattr(module, "run_agy", answer)
    monkeypatch.setattr(module.sys, "argv", ["screen_pending.py", "--repo", str(repo), *options])
    return module.main()


def test_only_clips_the_routing_rules_call_public_reach_the_model(
    tmp_path, monkeypatch, capsys
) -> None:
    repo, ledger = tmp_path / "archive", tmp_path / "ledger"
    ledger.mkdir()
    (ledger / "sensitive-domains.txt").write_text("# banks\nbank.example # mine\n")
    _clip(repo, "open")
    _clip(repo, "personal", sensitivity="private")
    _clip(repo, "closed", sensitivity="restricted")
    _clip(repo, "account", site="online.bank.example")
    _clip(repo, "contract", tags=["Legal"])
    prompts: list[str] = []

    def answer(prompt: str, _schema: Path) -> dict[str, object]:
        prompts.append(prompt)
        return {"verdicts": [{"id": "OPEN", "bucket": "ingest", "reason": "fits"}]}

    assert _screen(monkeypatch, repo, ledger, answer) == 0
    assert "Text of open" in prompts[0]
    for name in ("personal", "closed", "account", "contract"):
        assert f"Text of {name}" not in "".join(prompts)
    assert "4 private or sensitive clips" in capsys.readouterr().out
    assert len(list(repo.glob("classifications/*/screen-*.jsonl"))) == 1


def test_an_entry_that_matches_no_site_stops_the_run(tmp_path, monkeypatch) -> None:
    (tmp_path / "sensitive-domains.txt").write_text("a.example\nhttps://bank.example\n")
    _clip(tmp_path, "open")

    with pytest.raises(ValueError, match="line 2: not a host name"):
        _screen(monkeypatch, tmp_path, tmp_path, lambda *_: None)


def test_a_dry_run_calls_nothing_and_writes_nothing(tmp_path, monkeypatch, capsys) -> None:
    _clip(tmp_path, "open")
    before = sorted(tmp_path.rglob("*"))

    assert _screen(monkeypatch, tmp_path, tmp_path, lambda *_: pytest.fail(), "--dry-run") == 0
    assert "Text of open" in capsys.readouterr().out
    assert sorted(tmp_path.rglob("*")) == before


def test_a_failing_model_command_is_asked_once_and_explained(tmp_path, monkeypatch, capsys) -> None:
    for name in ("a", "b", "c"):
        _clip(tmp_path, name)
    calls: list[object] = []

    def refuse(*args: object, **_: object) -> subprocess.CompletedProcess[str]:
        calls.append(args)
        return subprocess.CompletedProcess([], 1, "", "quota exceeded")

    module = load_capture_module("capture_screen_pending_run_agy")
    monkeypatch.setattr(module.subprocess, "run", refuse)
    run_agy = module.capture_screen_pending_run_agy

    assert _screen(monkeypatch, tmp_path, tmp_path, run_agy, "--batch", "1") == 1
    assert "quota exceeded" in capsys.readouterr().err
    assert len(calls) == 1
    assert not (tmp_path / "classifications").exists()
