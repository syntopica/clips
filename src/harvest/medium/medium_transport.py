"""Fetch one Medium URL, or POST one GraphQL body, using Python's TLS stack.

Medium sits behind Cloudflare, and the `cf_clearance` cookie Chrome earned is
bound to the TLS fingerprint of the client that earned it. Measured 2026-07-29
with an identical cookie jar and User-Agent: Python returns 200, while Node's
`fetch`, Node's `https` module and `curl` all return 403. Reordering ciphers and
adding browser-like headers changed nothing, because the rejection happens below
the header layer.

So the transport - and only the transport - runs here. Every piece of logic that
can be tested stays in TypeScript behind the injected `post` seam; this script
is the smallest possible thing that has to exist outside it.

Usage:
    medium_transport.py get <url>
    medium_transport.py post <graphql-url>   # request body on stdin

Headers arrive as JSON in the MEDIUM_HEADERS environment variable rather than on
argv, so cookies never appear in the process table.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "capture"))

import gzip
import json
import os
import time
import urllib.error
import urllib.request
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.clips.src.capture.https_only_redirect_handler import HttpsOnlyRedirectHandler
else:
    from https_only_redirect_handler import HttpsOnlyRedirectHandler

# Seconds to wait before asking again after a Cloudflare challenge. The challenge
# comes and goes: on 2026-12-24, 3 of 24 requests for one page drew it seconds
# apart, with and without Chrome's `cf_clearance`. One refusal used to cost the
# run its whole reading list.
CHALLENGE_PAUSES = (5, 20)


def run() -> int:
    """Write the response body to stdout; 1 when the far end answers with an HTTP error."""
    mode, url = sys.argv[1], sys.argv[2]
    headers = json.loads(os.environ["MEDIUM_HEADERS"])
    data = sys.stdin.buffer.read() if mode == "post" else None
    request = urllib.request.Request(url, data=data, headers=headers)
    opener = urllib.request.build_opener(HttpsOnlyRedirectHandler)
    pauses = iter(CHALLENGE_PAUSES)
    while True:
        try:
            with opener.open(request, timeout=60) as response:
                body = response.read()
                if response.headers.get("Content-Encoding") == "gzip":
                    body = gzip.decompress(body)
                sys.stdout.write(body.decode("utf-8", errors="replace"))
                return 0
        except urllib.error.HTTPError as error:
            # Cloudflare names its own refusal: without this a challenged session
            # reads like an expired login or a dead link.
            challenged = error.headers.get("cf-mitigated") == "challenge"
            pause = next(pauses, None) if challenged else None
            if pause is not None:
                time.sleep(pause)
                continue
            cause = " (Cloudflare challenge)" if challenged else ""
            sys.stderr.write(f"{url} returned {error.code}{cause}\n")
            return 1


if __name__ == "__main__":
    sys.exit(run())
