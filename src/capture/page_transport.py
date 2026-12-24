"""Fetch one web page, using Python's TLS stack.

The drain reaches arbitrary hosts, and a browser's TLS fingerprint is what gets
past the bot walls in front of a good share of them. Measured 2026-08-04 with
the same User-Agent and no cookies: Node's `fetch` returned 403 from both
medium.com and elpais.com, while this returned 200 from both.

That is the same reason `harvest/medium/medium_transport.py` exists, and the
finding turned out not to be about Medium: `cf_clearance` and its equivalents
are bound to the fingerprint of the client that earned them, so the question is
who is asking rather than what is being asked for.

Kept separate from the Medium transport rather than merged into it. That one
also POSTs GraphQL and carries a session; this one is a page fetcher with
caps, and giving one script both jobs would mean every caller inherits the
other's assumptions.

Headers arrive as JSON in PAGE_HEADERS rather than on argv, so a cookie never
appears in the process table.

The page goes to stdout as one JSON object, `{"html": ..., "url": ...}`, where
`url` is the address that served it after any redirect. A failure is one line on
stderr and an exit code the drain acts on: 75 when asking again later may work,
65 when it will not. A crash of this script is Python's own 1, and is no answer.

SPEC: docs/superpowers/specs/2026-08-04-general-extraction-design.md

Usage:
    page_transport.py <url>
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

import http.client
import json
import os
import time
import urllib.error
import urllib.request
import zlib
from http.client import HTTPMessage
from typing import IO, TYPE_CHECKING

__all__ = [
    "IO",
    "HTTPMessage",
    "HttpsOnlyRedirectHandler",
    "fetch",
    "http",
    "json",
    "os",
    "run",
    "sys",
    "time",
    "urllib",
]


if TYPE_CHECKING:
    from tools.clips.src.capture.capture_page_transport_fetch import (
        capture_page_transport_fetch as fetch,
    )
    from tools.clips.src.capture.https_only_redirect_handler import HttpsOnlyRedirectHandler
else:
    from capture_page_transport_fetch import capture_page_transport_fetch as fetch
    from https_only_redirect_handler import HttpsOnlyRedirectHandler

TIMEOUT_SECONDS = 30
MAX_BYTES = 16 * 1024 * 1024
MAX_REDIRECTS = 5
# Seconds to wait before asking again after a Cloudflare challenge, which comes
# and goes: see `medium_transport.py`.
CHALLENGE_PAUSES = (5, 20)
# sysexits.h EX_TEMPFAIL. The drain keeps the capture in the inbox on this one;
# any other failure writes the clip without a body and never fetches it again.
TEMPORARY_FAILURE = 75
# EX_DATAERR: the far end answered, and the answer will not change.
FINAL_FAILURE = 65
# Request timeout, too early and too many requests. Every 5xx is temporary too.
TEMPORARY_STATUS = frozenset({408, 425, 429})
FIRST_SERVER_ERROR = 500


def main() -> int:
    """Write the page to stdout; 2 for a non-https url, 75 or 65 for a failed fetch, 0 otherwise."""
    url = sys.argv[1]
    if not url.lower().startswith("https://"):
        sys.stderr.write(f"refusing a non-https url: {url}\n")
        return 2
    # Read before anything is asked: a fault here says nothing about the page.
    headers = json.loads(os.environ["PAGE_HEADERS"])
    pauses = iter(CHALLENGE_PAUSES)
    while True:
        try:
            text, served_from = fetch(url, headers)
            sys.stdout.write(json.dumps({"html": text, "url": served_from}))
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
            temporary = (
                challenged or error.code in TEMPORARY_STATUS or error.code >= FIRST_SERVER_ERROR
            )
            return TEMPORARY_FAILURE if temporary else FINAL_FAILURE
        except (OSError, http.client.HTTPException, EOFError, zlib.error) as error:
            # No answer at all: a timeout, a refused connection, a name that does
            # not resolve, or a body that stopped half-way or arrived damaged.
            sys.stderr.write(f"{url}: {error}\n")
            return TEMPORARY_FAILURE
        except ValueError as error:
            sys.stderr.write(f"{url}: {error}\n")
            return FINAL_FAILURE


run = main

if __name__ == "__main__":
    raise SystemExit(main())
