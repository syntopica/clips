#!/usr/bin/env python3
"""Print the conversations safe to delete, as JSON slices `purge.sh` injects.

Safe means backed up twice over: the id is taken from a rendered `.md` and only
survives if the matching `raw/<slug>.json` is also on disk and holds the tree. The
deleter has no lister of its own, so this file is the entire definition of what
the purge can reach - anything the account holds that the export does not is
unreachable by construction rather than by a check that could be skipped.

Each one goes out with the time of the copy on disk. The page compares it with
the account's own list and leaves alone whatever was continued since, because
the newer messages would exist nowhere else.

One conversation in this corpus carries NUL bytes inside its own content (an
invoice number the model echoed back), which makes `grep` treat the markdown as
binary and skip it. Python decodes it fine; a shell pipeline over the same files
silently returns one id short, which is how it was found.

Slices because chrome-cli hands its script to Chrome as an AppleEvent string,
and one 2000-entry literal is larger than that wants to carry.

Usage:  purge_queue.py <sources/chatgpt> [slice-size]
"""

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
    from tools.chatgpt.exported_pages import exported_pages
else:
    from epoch_seconds import epoch_seconds
    from exported_pages import exported_pages

UUID = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")

DEFAULT_SLICE = 200
# argv: script, sources/chatgpt, [slice]
REQUIRED_ARGS = 2
SLICE_ARG = 2


def main() -> int:
    """Print the conversations safe to delete, one JSON slice per line."""
    if len(sys.argv) < REQUIRED_ARGS:
        print("usage: purge_queue.py <sources/chatgpt> [slice]", file=sys.stderr)
        return 1
    out = Path(sys.argv[1])
    size = int(sys.argv[SLICE_ARG]) if len(sys.argv) > SLICE_ARG else DEFAULT_SLICE

    pages = {page.path: page for page in exported_pages(out)}
    ready: list[dict[str, str | float]] = []
    unpaired: list[str] = []
    for page in sorted(out.glob("*.md")):
        found = pages.get(page)
        if not found or not UUID.match(found.conversation_id):
            unpaired.append(f"{page.name}: no usable conversation_id")
            continue
        if found.updated is None:
            unpaired.append(f"{page.name}: no update time, so nothing says how old the copy is")
            continue
        raw = out / "raw" / f"{page.stem}.json"
        if not raw.is_file() or raw.stat().st_size == 0:
            unpaired.append(f"{page.name}: no raw json")
            continue
        try:
            tree = json.loads(raw.read_text(encoding="utf-8"))
        except ValueError as error:
            unpaired.append(f"{page.name}: raw json unreadable ({error})")
            continue
        fetched = epoch_seconds(tree.get("update_time")) if isinstance(tree, dict) else None
        if fetched is None or not tree.get("mapping"):
            unpaired.append(f"{page.name}: raw json does not hold a whole conversation")
            continue
        # The page's time can be the list's, ahead of the tree that was fetched.
        # What is on disk is only as new as the tree.
        ready.append({"id": found.conversation_id, "updated": min(found.updated, fetched)})

    for line in unpaired:
        print(f"withheld {line}", file=sys.stderr)
    print(f"{len(ready)} deletable, {len(unpaired)} withheld", file=sys.stderr)
    if len({entry["id"] for entry in ready}) != len(ready):
        print("duplicate ids in the export - refusing", file=sys.stderr)
        return 1
    for start in range(0, len(ready), size):
        print(json.dumps(ready[start : start + size], separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
