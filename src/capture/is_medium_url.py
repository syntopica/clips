"""Whether a URL is served by Medium itself, the one site the session cookies are for."""

from urllib.parse import urlsplit


def is_medium_url(url: str) -> bool:
    """The same answer `is-medium-host.ts` gives: https, medium.com or a name under it."""
    parts = urlsplit(url)
    host = (parts.hostname or "").lower()
    return parts.scheme.lower() == "https" and (
        host == "medium.com" or host.endswith(".medium.com")
    )
