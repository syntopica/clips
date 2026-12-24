#!/usr/bin/env python3
"""Print the conversations still to fetch, as JSON slices `run.sh` can inject.

The queue is the saved index minus everything already rendered to markdown and
unchanged since: a conversation that was continued is fetched again. So the
resume state is the export itself rather than a side file that can disagree
with it. A conversation the service will not hand over is left out and
named on stderr, or the export would never end. Slices because chrome-cli hands its script to Chrome as an AppleEvent
string, and one 2000-entry literal is larger than that wants to carry.

Usage:  queue.py <index.json> <sources/chatgpt> [slice-size]
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
    from tools.chatgpt.exported_pages import exported_pages
    from tools.chatgpt.is_newer import is_newer
    from tools.chatgpt.unfetchable import unfetchable
else:
    from epoch_seconds import epoch_seconds
    from exported_pages import exported_pages
    from is_newer import is_newer
    from unfetchable import unfetchable

DEFAULT_SLICE = 200
# argv: script, index.json, output-dir, [slice]
REQUIRED_ARGS = 3
SLICE_ARG = 3


def main() -> int:
    """Print the ids still to fetch, one JSON slice per line."""
    if len(sys.argv) < REQUIRED_ARGS:
        print("usage: queue.py <index.json> <output-dir> [slice]", file=sys.stderr)
        return 1
    index = Path(sys.argv[1])
    out = Path(sys.argv[2])
    size = int(sys.argv[SLICE_ARG]) if len(sys.argv) > SLICE_ARG else DEFAULT_SLICE

    held = {page.conversation_id: page.updated for page in exported_pages(out)}
    summaries = json.loads(index.read_text(encoding="utf-8"))["summaries"]
    gave_up = {key: entry for key, entry in unfetchable(out).items() if entry.get("gave_up")}
    todo = [
        {
            "id": summary["id"],
            "archived": bool(summary.get("archived")),
            "update_time": summary.get("update_time"),
        }
        for summary in summaries
        if summary.get("id")
        and summary["id"] not in gave_up
        and (
            summary["id"] not in held
            or is_newer(epoch_seconds(summary.get("update_time")), held[summary["id"]])
        )
    ]
    print(f"{len(todo)} to fetch, {len(held)} already exported", file=sys.stderr)
    for identifier, entry in gave_up.items():
        print(f"gave up on {identifier}: {entry['reason']}", file=sys.stderr)
    for start in range(0, len(todo), size):
        print(json.dumps(todo[start : start + size], separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
