"""Pending clips: extracted from screen_pending.py."""

import json
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.capture_screen_pending_clip_body import (
        capture_screen_pending_clip_body as clip_body,
    )
    from tools.capture.may_be_screened import may_be_screened
else:
    from capture_screen_pending_clip_body import capture_screen_pending_clip_body as clip_body
    from may_be_screened import may_be_screened

EXCERPT_CHARS = 1400


def pending_clips(repo: Path, domains: list[str]) -> tuple[list[dict[str, Any]], int]:
    """The clips under `clips/pending/` a model may see, and how many it may not.

    Oldest first, each with its excerpt.
    """
    clips = []
    withheld = 0
    for metadata_path in sorted(repo.glob("clips/pending/**/metadata.json")):
        metadata = json.loads(metadata_path.read_text())
        if not may_be_screened(metadata, domains):
            withheld += 1
            continue
        directory = metadata_path.parent
        clips.append(
            {
                "id": metadata["clip_id"],
                "title": metadata.get("title", ""),
                "site": metadata.get("site", ""),
                "url": metadata.get("normalized_url") or metadata.get("url", ""),
                "excerpt": clip_body(directory)[:EXCERPT_CHARS],
            }
        )
    return clips, withheld
