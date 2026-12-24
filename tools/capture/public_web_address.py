"""Which addresses a tool may ask on behalf of a captured page."""

import ipaddress
import socket
from urllib.parse import urlsplit


def public_web_address(url: str) -> str:
    """The address back, or a ValueError when it is not a page on the public web.

    An image address comes out of a page somebody else wrote. Asked for as it
    stands, it can name a file of this machine or a service on its network, and
    the answer would be committed to the archive.
    """
    parts = urlsplit(url)
    if parts.scheme.lower() not in {"http", "https"} or not parts.hostname:
        raise ValueError(f"not a web address: {url}")
    answers = socket.getaddrinfo(parts.hostname, parts.port or None, proto=socket.IPPROTO_TCP)
    for answer in answers:
        if not ipaddress.ip_address(answer[4][0]).is_global:
            raise ValueError(f"not a public address: {parts.hostname}")
    return url
