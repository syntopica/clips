"""The verdicts one triage topic file holds."""

import re
import sqlite3
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.bucket_for import bucket_for
    from tools.capture.lookup_capture import lookup_capture
    from tools.capture.url_index import normalize
else:
    from bucket_for import bucket_for
    from lookup_capture import lookup_capture
    from url_index import normalize

ENTRY = re.compile(r"^\s*-\s+(?:(\[[^\]]*\])\s+)?\[([^\]]*)\]\((https?://[^\s)]+)\)")
HEADINGS = {"## ingest": "ingest", "## review": "review", "## rejected": "rejected"}


def triage_file_rows(
    path: Path, harvest_date: str, connection: sqlite3.Connection
) -> list[dict[str, Any]]:
    """One row per entry line, bucketed by its marker or the section it is in.

    `model` names the harvest: the markdown does not say which model judged it.
    """
    rows: list[dict[str, Any]] = []
    heading_bucket = "review"
    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        lowered = line.lower()
        heading = next((key for key in HEADINGS if lowered.startswith(key)), None)
        if heading is not None:
            heading_bucket = HEADINGS[heading]
            continue
        match = ENTRY.match(line)
        if not match:
            continue
        marker, title, url = match.groups()
        rows.append(
            {
                "capture_id": lookup_capture(connection, url),
                "normalized_url": normalize(url),
                "title": title,
                "bucket": bucket_for(marker or "", heading_bucket),
                "topic": path.stem,
                "reason": "imported from triage markdown",
                "model": f"triage {harvest_date}",
                "prompt_sha256": None,
                "classified_at": harvest_date,
            }
        )
    return rows
