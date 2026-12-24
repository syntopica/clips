"""Decode a fetched page the way a browser would, or refuse it as something else."""

import codecs
import re

READABLE_TYPES = frozenset(
    {"text/html", "application/xhtml+xml", "text/plain", "text/markdown", "text/x-markdown"}
)

# What a file that is not text begins with, for a server that names no type or
# the wrong one.
BINARY_SIGNATURES = {
    b"%PDF-": "application/pdf",
    b"PK\x03\x04": "application/zip",
    b"\x89PNG": "image/png",
    b"\xff\xd8\xff": "image/jpeg",
    b"GIF8": "image/gif",
}

BYTE_ORDER_MARKS = {
    codecs.BOM_UTF8: "utf-8-sig",
    codecs.BOM_UTF16_LE: "utf-16",
    codecs.BOM_UTF16_BE: "utf-16",
}

META_CHARSET = re.compile(rb"""<meta\b[^>]*?charset\s*=\s*["']?\s*([\w.:-]+)""", re.IGNORECASE)
# A meta tag has to come early to count; browsers look at the first 1024 bytes.
META_SCAN_BYTES = 4096


def page_text(body: bytes, content_type: str) -> str:
    """The page as text, by its byte order mark, header, meta tag, then UTF-8.

    Decoding everything as UTF-8 turned each accented letter of a Latin-1 page
    into a replacement character, and turned a PDF into an article of noise that
    ingest then paid a model to read.
    """
    declared, _, parameters = content_type.partition(";")
    media_type = declared.strip().lower()
    signature = next(
        (name for start, name in BINARY_SIGNATURES.items() if body.startswith(start)), None
    )
    if signature is not None or (media_type and media_type not in READABLE_TYPES):
        raise ValueError(f"not a web page: {signature or media_type}")
    return body.decode(_encoding(body, parameters), errors="replace")


def _encoding(body: bytes, parameters: str) -> str:
    for mark, encoding in BYTE_ORDER_MARKS.items():
        if body.startswith(mark):
            return encoding
    header = re.search(r"""charset\s*=\s*["']?([\w.:-]+)""", parameters, re.IGNORECASE)
    meta = META_CHARSET.search(body[:META_SCAN_BYTES])
    # A meta tag that could be read as ASCII is not in UTF-16, whatever it says.
    for name in (
        header.group(1) if header else "",
        meta.group(1).decode("ascii", "ignore") if meta else "",
    ):
        encoding = _python_encoding(name)
        if encoding is not None and not (header is None and encoding.startswith("utf-16")):
            return encoding
    return "utf-8"


def _python_encoding(name: str) -> str | None:
    """The codec for a declared name, or None when Python knows no text codec by it."""
    try:
        "".encode(name)
        encoding = codecs.lookup(name).name
    except (LookupError, ValueError):
        return None
    # Pages that say Latin-1 are written in Windows-1252, and browsers read them so.
    return "cp1252" if encoding in {"iso8859-1", "ascii"} else encoding
