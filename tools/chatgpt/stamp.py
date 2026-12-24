"""Stamp: extracted from convert.py."""

from datetime import UTC, datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
else:
    from epoch_seconds import epoch_seconds


def stamp(value: str | float | None) -> str:
    """A ChatGPT timestamp as an ISO-8601 UTC string, empty when absent."""
    seconds = epoch_seconds(value)
    return "" if seconds is None else datetime.fromtimestamp(seconds, tz=UTC).isoformat()
