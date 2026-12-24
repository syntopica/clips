"""What counts as a saved image: all of its bytes, and an answer that is an image."""

import threading
from collections.abc import Iterator
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from tests.capture_modules import load_capture_module

ANSWERS = {
    "/whole.png": ("image/png", b"image", 5),
    "/dropped.png": ("image/png", b"ima", 100),
    "/untyped.png": (None, b"image", 5),
    "/unlabelled.png": ("binary/octet-stream", b"image", 5),
    "/notice.png": ("text/html; charset=utf-8", b"<p>No hotlinking</p>", 20),
}


class Images(BaseHTTPRequestHandler):
    """Answers each path as `ANSWERS` says, then drops the connection."""

    def do_GET(self) -> None:
        content_type, body, declared = ANSWERS[self.path]
        self.send_response(200)
        if content_type:
            self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(declared))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args: object) -> None:
        """Keep the test output quiet."""


@pytest.fixture()
def fetch(monkeypatch) -> Iterator[object]:
    module = load_capture_module("capture_backfill_assets_fetch")
    monkeypatch.setattr(module, "public_web_address", lambda url: url)
    monkeypatch.setenv("no_proxy", "127.0.0.1")
    server = HTTPServer(("127.0.0.1", 0), Images)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield lambda path: module.capture_backfill_assets_fetch(
        f"http://127.0.0.1:{server.server_port}{path}"
    )
    server.shutdown()
    server.server_close()


def test_an_image_cut_short_by_a_dropped_connection_is_a_failure(fetch) -> None:
    assert fetch("/dropped.png") == (None, "truncated", None)


def test_a_notice_served_in_place_of_an_image_is_a_failure(fetch) -> None:
    assert fetch("/notice.png") == (None, "not-an-image", None)


@pytest.mark.parametrize("path", ["/whole.png", "/untyped.png", "/unlabelled.png"])
def test_a_whole_image_is_kept_even_when_the_host_does_not_name_its_type(fetch, path) -> None:
    assert fetch(path) == (b"image", "ok", ANSWERS[path][0])
