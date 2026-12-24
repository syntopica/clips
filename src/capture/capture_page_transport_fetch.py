"""Fetch: extracted from page_transport.py."""

import gzip
import http.client
import urllib.error
import urllib.request
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.clips.src.capture.https_only_redirect_handler import HttpsOnlyRedirectHandler
    from tools.clips.src.capture.page_text import page_text
else:
    from https_only_redirect_handler import HttpsOnlyRedirectHandler
    from page_text import page_text

TIMEOUT_SECONDS = 30

MAX_BYTES = 16 * 1024 * 1024


def capture_page_transport_fetch(url: str, headers: dict[str, str]) -> tuple[str, str]:
    """The page's text and the address it was served from, after any redirect.

    The body is capped while reading rather than trusted from a header:
    `Content-Length` is a claim by the far end and is absent on a chunked
    response, so the cap is enforced against what actually arrives.
    """
    opener = urllib.request.build_opener(HttpsOnlyRedirectHandler)
    with opener.open(
        urllib.request.Request(url, headers=headers), timeout=TIMEOUT_SECONDS
    ) as response:
        body: bytes = response.read(MAX_BYTES + 1)
        if len(body) > MAX_BYTES:
            raise ValueError(f"response exceeds {MAX_BYTES} bytes")
        # A read with a size says nothing when the connection closed early.
        if response.length:
            raise http.client.IncompleteRead(body, response.length)
        if response.headers.get("Content-Encoding") == "gzip":
            body = gzip.decompress(body)
        return page_text(body, response.headers.get("Content-Type") or ""), response.geturl()
