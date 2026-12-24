"""Normalize: extracted from url_index.py."""

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.identity_query import identity_query
else:
    from identity_query import identity_query


def capture_url_index_normalize(url: str) -> str:
    """Strip the parts that make the same article look like two URLs.

    Medium appends tracking parameters and a `?source=` provenance chain, and the
    same article circulates with and without a trailing slash. What is left of
    the query names the page: `item?id=1` and `item?id=2` are two.

    A kept value is **not** lowercased while everything else is. YouTube video
    ids are case-sensitive - `zmrPY6S1FwY` - so folding their case would make
    one page of two. The base string stays lowercased whole, path included,
    because that is what the rows already in this index were keyed with.
    """
    without_query = url.split("?", maxsplit=1)[0].split("#", maxsplit=1)[0]
    return without_query.rstrip("/").lower() + identity_query(url)
