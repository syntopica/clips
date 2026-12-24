"""Fetch: extracted from backfill_assets.py."""

import re
import urllib.error
import urllib.request
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.public_redirect_handler import PublicRedirectHandler
    from tools.capture.public_web_address import public_web_address
else:
    from public_redirect_handler import PublicRedirectHandler
    from public_web_address import public_web_address

TIMEOUT_SECONDS = 30

MAX_ASSET_BYTES = 25 * 1024 * 1024

# Storage services call an image they were told nothing about an octet stream.
IMAGE_TYPE = re.compile(r"\s*(image/|(application|binary)/octet-stream)", re.IGNORECASE)

USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/140.0 Safari/537.36"
)


def capture_backfill_assets_fetch(url: str) -> tuple[bytes | None, str, str | None]:
    """Returns (body, status, content_type). Status is 'ok' or a reason."""
    try:
        request = urllib.request.Request(
            public_web_address(url), headers={"User-Agent": USER_AGENT}
        )
        opener = urllib.request.build_opener(PublicRedirectHandler)
        with opener.open(request, timeout=TIMEOUT_SECONDS) as response:
            body = response.read(MAX_ASSET_BYTES + 1)
            if len(body) > MAX_ASSET_BYTES:
                return None, "too-large", None
            # A read with a size returns what arrived before a dropped connection.
            if response.length:
                return None, "truncated", None
            content_type = response.headers.get("Content-Type")
            # An expired or hotlinked address is often answered with a 200 notice.
            if content_type and not IMAGE_TYPE.match(content_type):
                return None, "not-an-image", None
            return body, "ok", content_type
    except urllib.error.HTTPError as error:
        return None, f"http-{error.code}", None
    except Exception as error:
        return None, f"error-{type(error).__name__}", None
