"""The part of an address's query that says which page it is."""

import re
from typing import TYPE_CHECKING
from urllib.parse import urlsplit

if TYPE_CHECKING:
    from tools.capture.is_tracking_parameter import is_tracking_parameter
else:
    from is_tracking_parameter import is_tracking_parameter

IDENTITY_QUERY_PARAMS = {
    "youtube.com": ("v",),
    "www.youtube.com": ("v",),
    "m.youtube.com": ("v",),
}

PATH_IS_IDENTITY_HOST = re.compile(r"(?:.*\.)?(?:medium|x|twitter)\.com|youtu\.be")
PATH_IS_IDENTITY = re.compile(r".*-[\da-f]{12}|/p/[^/]+")


def identity_query(url: str) -> str:
    """The query without what is about the visit, `?` included, or nothing.

    The answer of `src/harvest/newsletter/identity-query.ts`, with one list of
    examples behind the tests of both.
    """
    parts = urlsplit(url.strip())
    host = parts.netloc.lower()
    only = IDENTITY_QUERY_PARAMS.get(host)
    path = parts.path.removesuffix("/")
    if only is None and (PATH_IS_IDENTITY_HOST.fullmatch(host) or PATH_IS_IDENTITY.fullmatch(path)):
        return ""
    kept = []
    for pair in parts.query.split("&"):
        name = pair.split("=", maxsplit=1)[0]
        if name in only if only is not None else name and not is_tracking_parameter(name):
            kept.append(pair)
    return "?" + "&".join(sorted(kept)) if kept else ""
