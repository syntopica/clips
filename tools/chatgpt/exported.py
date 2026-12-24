#!/usr/bin/env python3
"""Print what the export holds, as JSON slices `run.sh` can inject.

The collector lists the account and fetches what is missing here or has changed
since, so each entry is `[conversation id, last update in epoch seconds]`.

Usage:  exported.py <sources/chatgpt> [slice-size]
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.exported_pages import exported_pages
else:
    from exported_pages import exported_pages

DEFAULT_SLICE = 200
# argv: script, sources/chatgpt, [slice]
REQUIRED_ARGS = 2
SLICE_ARG = 2


def main() -> int:
    """Print the exported conversations, one JSON slice per line."""
    if len(sys.argv) < REQUIRED_ARGS:
        print("usage: exported.py <sources/chatgpt> [slice]", file=sys.stderr)
        return 1
    size = int(sys.argv[SLICE_ARG]) if len(sys.argv) > SLICE_ARG else DEFAULT_SLICE
    held = [[page.conversation_id, page.updated] for page in exported_pages(Path(sys.argv[1]))]
    print(f"{len(held)} already exported", file=sys.stderr)
    for start in range(0, len(held), size):
        print(json.dumps(held[start : start + size], separators=(",", ":")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
