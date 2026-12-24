"""An image address comes from a captured page, so it may not reach this machine's network."""

import urllib.request
from http.client import HTTPMessage

import pytest

from tests.capture_modules import load_capture_module


@pytest.mark.parametrize(
    "url",
    [
        "file:///etc/hostname",
        "ftp://93.184.216.34/a.png",
        "http://127.0.0.1:8080/a.png",
        "http://169.254.169.254/latest/meta-data",
        "https://192.168.1.1/a.png",
        "https://[::1]/a.png",
    ],
)
def test_an_address_off_the_public_web_is_never_asked(url: str) -> None:
    fetch = load_capture_module("capture_backfill_assets_fetch").capture_backfill_assets_fetch

    assert fetch(url) == (None, "error-ValueError", None)
    handler = load_capture_module("public_redirect_handler").PublicRedirectHandler()
    with pytest.raises(ValueError, match="not a"):
        handler.redirect_request(
            urllib.request.Request("https://93.184.216.34/a.png"),
            None,
            302,
            "Found",
            HTTPMessage(),
            url,
        )


def test_a_public_address_goes_through() -> None:
    url = "https://93.184.216.34/a.png"

    assert load_capture_module("public_web_address").public_web_address(url) == url
