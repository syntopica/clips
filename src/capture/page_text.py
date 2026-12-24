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

XML_TYPES = frozenset({"text/xml", "application/xml"})

# The WHATWG Encoding Standard's names for what browsers decode with a wider
# table than the one the name says. Read by the narrow one, a page loses each
# character that is only in the wide one.
WIDER_CODECS = {
    "iso8859-1": "cp1252",
    "ascii": "cp1252",
    "iso8859-9": "cp1254",
    "iso8859-11": "cp874",
    "tis-620": "cp874",
    "gb2312": "gb18030",
    "gbk": "gb18030",
    "shift_jis": "cp932",
    "euc_kr": "cp949",
}
# Names browsers know and Python does not.
CODEC_NAMES = {"x-sjis": "cp932", "x-gbk": "gb18030", "windows-874": "cp874"}

XML_CHARSET = re.compile(rb"""^\s*<\?xml\b[^>]*?encoding\s*=\s*["']([\w.:-]+)""")
META_CHARSET = re.compile(rb"""<meta\b[^>]*?charset\s*=\s*["']?\s*([\w.:-]+)""", re.IGNORECASE)
# A meta tag has to come early to count; browsers look at the first 1024 bytes.
META_SCAN_BYTES = 4096


def page_text(body: bytes, content_type: str) -> str:
    """The page as text, by its byte order mark, header, own declaration, then UTF-8.

    Decoding everything as UTF-8 turned each accented letter of a Latin-1 page
    into a replacement character, and turned a PDF into an article of noise that
    ingest then paid a model to read.
    """
    declared, _, parameters = content_type.partition(";")
    # A header sent twice arrives as one value with a comma in it.
    media_type = declared.partition(",")[0].strip().lower()
    signature = next(
        (name for start, name in BINARY_SIGNATURES.items() if body.startswith(start)), None
    )
    readable = (
        not media_type
        or media_type in READABLE_TYPES
        or (media_type in XML_TYPES and b"<html" in body[:META_SCAN_BYTES].lower())
    )
    if signature is not None or not readable:
        raise ValueError(f"not a web page: {signature or media_type}")
    return body.decode(_encoding(body, parameters), errors="replace")


def _encoding(body: bytes, parameters: str) -> str:
    for mark, encoding in BYTE_ORDER_MARKS.items():
        if body.startswith(mark):
            return encoding
    header = re.search(r"""charset\s*=\s*["']?([\w.:-]+)""", parameters, re.IGNORECASE)
    meta = XML_CHARSET.search(body[:META_SCAN_BYTES]) or META_CHARSET.search(body[:META_SCAN_BYTES])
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
        known = CODEC_NAMES.get(name.lower(), name)
        "".encode(known)
        encoding = codecs.lookup(known).name
    except (LookupError, ValueError):
        return None
    return WIDER_CODECS.get(encoding, encoding)
