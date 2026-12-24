"""What the page transport's exit code and stderr say about each way a fetch can fail."""

import http.client
import json
import urllib.error
import zlib
from http.client import HTTPMessage
from types import ModuleType

import pytest

from tests.clips_modules import load_clips_module


@pytest.fixture(scope="module")
def page_transport() -> ModuleType:
    return load_clips_module("page_transport", "capture/page_transport.py")


def test_run_reports_the_status_code_on_an_http_error(
    page_transport: ModuleType,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def fetch(url: str, headers: dict[str, str]) -> tuple[str, str]:
        raise urllib.error.HTTPError(url, 403, "Forbidden", HTTPMessage(), None)

    monkeypatch.setattr(page_transport, "fetch", fetch)
    monkeypatch.setattr(page_transport.sys, "argv", ["p", "https://example.com"])
    monkeypatch.setenv("PAGE_HEADERS", "{}")

    assert page_transport.run() == 65
    assert capsys.readouterr().err == "https://example.com returned 403\n"


@pytest.mark.parametrize(
    ("failure", "code"),
    [
        (urllib.error.HTTPError("u", 404, "", HTTPMessage(), None), 65),
        (urllib.error.HTTPError("u", 429, "", HTTPMessage(), None), 75),
        (urllib.error.HTTPError("u", 503, "", HTTPMessage(), None), 75),
        (TimeoutError("timed out"), 75),
        (http.client.IncompleteRead(b"<html>", 90), 75),
        (EOFError("Compressed file ended"), 75),
        (zlib.error("invalid stored block lengths"), 75),
        (urllib.error.URLError("nodename nor servname provided"), 75),
        (ValueError("not a web page: application/pdf"), 65),
    ],
)
def test_run_tells_a_failure_worth_retrying_from_a_final_one(
    page_transport: ModuleType, monkeypatch: pytest.MonkeyPatch, failure: Exception, code: int
) -> None:
    def fetch(url: str, headers: dict[str, str]) -> tuple[str, str]:
        raise failure

    monkeypatch.setattr(page_transport, "fetch", fetch)
    monkeypatch.setattr(page_transport.sys, "argv", ["p", "https://example.com"])
    monkeypatch.setenv("PAGE_HEADERS", "{}")

    assert page_transport.run() == code


def test_run_waits_out_a_cloudflare_challenge_and_names_one_that_stays(
    page_transport: ModuleType,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    answers: list[tuple[str, str]] = []
    pauses: list[float] = []

    def fetch(url: str, headers: dict[str, str]) -> tuple[str, str]:
        if len(pauses) == 1 and answers:
            return answers.pop()
        challenge = HTTPMessage()
        challenge["cf-mitigated"] = "challenge"
        raise urllib.error.HTTPError(url, 403, "Forbidden", challenge, None)

    monkeypatch.setattr(page_transport, "fetch", fetch)
    monkeypatch.setattr(page_transport.time, "sleep", pauses.append)
    monkeypatch.setattr(page_transport.sys, "argv", ["p", "https://example.com"])
    monkeypatch.setenv("PAGE_HEADERS", "{}")

    assert page_transport.run() == page_transport.TEMPORARY_FAILURE
    assert capsys.readouterr().err == "https://example.com returned 403 (Cloudflare challenge)\n"
    assert pauses == [5, 20]

    pauses.clear()
    answers.append(("<html>hi</html>", "https://example.com"))
    assert page_transport.run() == 0
    assert json.loads(capsys.readouterr().out)["html"] == "<html>hi</html>"
    assert pauses == [5]


def test_run_reports_any_other_failure_on_stderr(
    page_transport: ModuleType,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    def fetch(url: str, headers: dict[str, str]) -> tuple[str, str]:
        raise ValueError("response exceeds 16777216 bytes")

    monkeypatch.setattr(page_transport, "fetch", fetch)
    monkeypatch.setattr(page_transport.sys, "argv", ["p", "https://example.com"])
    monkeypatch.setenv("PAGE_HEADERS", "{}")

    assert page_transport.run() == 65
    assert "response exceeds 16777216 bytes" in capsys.readouterr().err


def test_malformed_headers_are_a_fault_of_this_machine_and_not_an_answer(
    page_transport: ModuleType, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(page_transport, "fetch", lambda *a: ("", ""))
    monkeypatch.setattr(page_transport.sys, "argv", ["p", "https://example.com"])
    monkeypatch.setenv("PAGE_HEADERS", "not json")

    # Raised, so the script ends with Python's 1, which the drain tries again.
    with pytest.raises(json.JSONDecodeError):
        page_transport.run()
