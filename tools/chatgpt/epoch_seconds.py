"""One reading of the two ways ChatGPT writes a time."""

from datetime import UTC, datetime


def epoch_seconds(value: str | float | None) -> float | None:
    """Seconds since 1970, or None when there is no readable time.

    A conversation's tree carries a number and the conversation list an ISO
    string; comparing them is how a copy is known to be old. A string without an
    offset is UTC.
    """
    if not value:
        return None
    try:
        return float(value)
    except ValueError:
        pass
    try:
        parsed = datetime.fromisoformat(str(value))
    except ValueError:
        return None
    return (parsed if parsed.tzinfo else parsed.replace(tzinfo=UTC)).timestamp()
