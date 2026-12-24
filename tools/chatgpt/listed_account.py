#!/usr/bin/env python3
"""Print the account an index was listed for, as the JSON `run.sh` injects.

`null` for an index made before the account was recorded: the collector then has
nothing to compare the logged-in account with.

Usage:  listed_account.py <index.json>
"""

import json
import sys
from pathlib import Path

REQUIRED_ARGS = 2


def main() -> int:
    """Print the account as one line of JSON."""
    if len(sys.argv) < REQUIRED_ARGS:
        print("usage: listed_account.py <index.json>", file=sys.stderr)
        return 1
    print(json.dumps(json.loads(Path(sys.argv[1]).read_text(encoding="utf-8")).get("account")))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
