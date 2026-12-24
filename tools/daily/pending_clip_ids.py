#!/usr/bin/env python3
"""Print the id of every waiting clip, oldest capture first.

`clips status --items` names clips by an opaque id that `--clip` does not
accept, so the ids come from the store itself.

A file that cannot be read is named on stderr and passed over: one damaged
`metadata.json` used to stop the listing, and the day then ended normally with
0 clips waiting.

Usage:  pending_clip_ids.py <archive>/clips/pending
"""

import json
import sys
from pathlib import Path


def main() -> int:
    """List the ids; 1 when there is no such directory."""
    pending = Path(sys.argv[1])
    if not pending.is_dir():
        print(f"{pending} is not a directory", file=sys.stderr)
        return 1
    rows = []
    for path in pending.rglob("metadata.json"):
        try:
            meta = json.loads(path.read_text(encoding="utf-8"))
            rows.append((str(meta.get("clipped_at") or ""), str(meta["clip_id"])))
        except (OSError, ValueError, KeyError, AttributeError) as error:
            print(f"passed over {path}: {error!r}", file=sys.stderr)
    for _, clip_id in sorted(rows):
        print(clip_id)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
