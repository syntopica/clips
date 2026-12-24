"""Remember which conversations could not be fetched, and which never will be."""

import json
import re
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.unfetchable import UNFETCHABLE_FILE, unfetchable
else:
    from unfetchable import UNFETCHABLE_FILE, unfetchable

# The service answers these for a conversation that no longer exists.
GONE = re.compile(r"-> (?:404|410)$")
# A damaged conversation answers a server error every time, and so does an
# outage, so it takes several runs of a dozen attempts each to give up on one.
DAMAGED = re.compile(r"retries exhausted on 5\d\d$")
ATTEMPTS = 3


def record_unfetchable(out: Path, fetched: set[str], failed: dict[str, str]) -> None:
    """Update the record with what one conversion saw.

    A failure that says nothing about the conversation - a lost session, the
    rate limit - is not counted, or one bad night would drop them all.
    """
    recorded = unfetchable(out)
    kept = {key: entry for key, entry in recorded.items() if key not in fetched}
    for identifier, reason in failed.items():
        gone = GONE.search(reason) is not None
        if not gone and DAMAGED.search(reason) is None:
            continue
        failures = kept.get(identifier, {}).get("failures", 0) + 1
        kept[identifier] = {
            "reason": reason,
            "failures": failures,
            "gave_up": gone or failures >= ATTEMPTS,
        }
    if kept != recorded:
        (out / "raw" / UNFETCHABLE_FILE).write_text(
            json.dumps(kept, ensure_ascii=False, indent=1), encoding="utf-8"
        )
