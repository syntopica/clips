"""A full-text reading pass: what a batch held, and the verdicts recorded for it.

The failure this covers: verdicts were recorded for whatever the bucket's
positions held on the day of recording, so articles nobody had read were
written down as "read in full, nothing kept".
"""

import json

import pytest

from tests.capture_modules import load_capture_module, write_clip

RUN = "2026-08-10"


@pytest.fixture
def repo(tmp_path, monkeypatch):
    for name in ("a", "b", "c"):
        _capture(tmp_path, name, f"Body of {name}.")
    _classify(tmp_path, "a", "b", "c")
    for script in ("read_batch", "record_reading"):
        module = load_capture_module(script)
        monkeypatch.setattr(module, "default_capture_archive", lambda: tmp_path)
    (tmp_path / "pass").mkdir()
    return tmp_path


def _capture(repo, name, text) -> None:
    files = {} if text is None else {"index.md": text}
    metadata = {"url": f"https://a/{name}", "clip_id": name.upper()}
    write_clip(repo, f"clips/pending/{name}", metadata, files)
    load_capture_module("url_index").rebuild(repo)


def _classify(repo, *names) -> None:
    run = repo / "classifications" / "2026-08-01"
    run.mkdir(parents=True, exist_ok=True)
    rows = [{"normalized_url": f"https://a/{name}", "bucket": "review"} for name in names]
    (run / "run.jsonl").write_text("".join(json.dumps(row) + "\n" for row in rows))


def _run(monkeypatch, script, *operands) -> int:
    module = load_capture_module(script)
    monkeypatch.setattr(module.sys, "argv", [f"{script}.py", *(str(value) for value in operands)])
    return module.main()


def _read(monkeypatch, repo, offset=0, count=45) -> None:
    assert _run(monkeypatch, "read_batch", "review", offset, count, repo / "pass" / "b.txt") == 0


def _record(monkeypatch, repo) -> int:
    return _run(monkeypatch, "record_reading", "review", repo / "pass", RUN)


def _findings(repo, batch=1, kept="a") -> None:
    (repo / "pass" / f"review-b{batch}-findings.md").write_text(
        f"### https://a/{kept}\n\n- What is worth keeping: the eval harness\n"
    )


def _recorded(repo) -> dict[str, str]:
    path = repo / "classifications" / RUN / "full-text-read-review.jsonl"
    rows = [json.loads(line) for line in path.read_text().splitlines()]
    return {row["normalized_url"]: row["bucket"] for row in rows}


def test_a_pass_records_both_the_keeps_and_the_drops(repo, monkeypatch, capsys) -> None:
    _read(monkeypatch, repo)
    _findings(repo)
    (repo / "pass" / "review-b1-dropped.md").write_text("- https://a/b - marketing, no method\n")

    assert _record(monkeypatch, repo) == 0

    assert _recorded(repo) == {
        "https://a/a": "ingest",
        "https://a/b": "read-no-value",
        "https://a/c": "read-no-value",
    }
    printed = capsys.readouterr().out
    assert "1 kept, 2 dropped" in printed
    assert "1 drops carry no recorded reason" in printed


@pytest.mark.parametrize("text", [None, " \n"])
def test_an_article_without_text_gets_no_verdict(repo, monkeypatch, capsys, text) -> None:
    (repo / "clips" / "pending" / "b" / "index.md").unlink()
    if text is not None:
        (repo / "clips" / "pending" / "b" / "index.md").write_text(text)
    _read(monkeypatch, repo)
    assert "1 left out: no text on disk" in capsys.readouterr().out
    _findings(repo)

    assert _record(monkeypatch, repo) == 0

    assert set(_recorded(repo)) == {"https://a/a", "https://a/c"}


def test_an_article_added_after_the_reading_gets_no_verdict(repo, monkeypatch) -> None:
    _read(monkeypatch, repo, 0, 2)
    _findings(repo)
    _capture(repo, "0", "Harvested later, sorted first.")
    _classify(repo, "0", "a", "b", "c")

    assert _record(monkeypatch, repo) == 0

    assert set(_recorded(repo)) == {"https://a/a", "https://a/b"}


def test_every_batch_with_findings_is_recorded(repo, monkeypatch) -> None:
    _read(monkeypatch, repo, 0, 2)
    _read(monkeypatch, repo, 2, 2)
    _findings(repo, 2, "c")

    assert _record(monkeypatch, repo) == 0

    assert _recorded(repo) == {"https://a/c": "ingest"}


def test_a_batch_with_no_articles_list_stops_the_recording(repo, monkeypatch, capsys) -> None:
    _findings(repo)

    assert _record(monkeypatch, repo) == 1

    assert "review-b1-articles.json" in capsys.readouterr().err
    assert not (repo / "classifications" / RUN).exists()


def test_a_directory_without_findings_records_nothing(repo, monkeypatch, capsys) -> None:
    assert _record(monkeypatch, repo) == 1

    assert "review-b<n>-findings.md" in capsys.readouterr().err
    assert not (repo / "classifications" / RUN).exists()


def test_recording_never_drops_verdicts_already_on_disk(repo, monkeypatch, capsys) -> None:
    _read(monkeypatch, repo)
    _findings(repo)
    assert _record(monkeypatch, repo) == 0
    before = _recorded(repo)
    (repo / "pass" / "review-b1-articles.json").write_text('["https://a/a"]')

    assert _record(monkeypatch, repo) == 1

    assert "verdicts for 2 article(s)" in capsys.readouterr().err
    assert _recorded(repo) == before


def test_a_batch_does_not_replace_the_list_findings_were_made_from(
    repo, monkeypatch, capsys
) -> None:
    _read(monkeypatch, repo, offset=0, count=2)
    _findings(repo)
    listed = (repo / "pass" / "review-b1-articles.json").read_text()

    # The same number, for other articles: the numbers count batches of one size.
    output = repo / "pass" / "b.txt"
    assert _run(monkeypatch, "read_batch", "review", 0, 3, output) == 1
    assert "another directory" in capsys.readouterr().err
    assert (repo / "pass" / "review-b1-articles.json").read_text() == listed
    assert _run(monkeypatch, "read_batch", "review", 0, 2, output) == 0
