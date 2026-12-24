"""One conversation page of the export."""

from pathlib import Path
from typing import NamedTuple


class ExportedPage(NamedTuple):
    """A page's file, the conversation it holds, and how recent that copy is."""

    path: Path
    conversation_id: str
    updated: float | None
