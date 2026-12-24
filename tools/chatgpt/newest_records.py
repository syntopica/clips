"""The newest copy of every conversation in a set of downloaded parts."""

import json
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.chatgpt.last_update import last_update
else:
    from last_update import last_update

Record = dict[str, Any]


def newest_records(parts: list[Path]) -> tuple[dict[str, Record], dict[str, str]]:
    """Records by conversation id, and the error of each one no part holds.

    A conversation continued between two runs is in the parts of both.
    """
    found: dict[str, Record] = {}
    failed: dict[str, str] = {}
    for part in parts:
        payload = json.loads(part.read_text(encoding="utf-8"))
        for record in payload.get("exported") or []:
            summary = record.get("summary") or {}
            identifier = summary.get("id")
            if not identifier:
                continue
            tree = record.get("tree")
            if tree is None:
                failed[identifier] = record.get("error", "no tree")
                continue
            record = {"summary": summary, "tree": tree, "updated": last_update(summary, tree)}
            held = found.get(identifier)
            if held is None or (record["updated"] or 0) >= (held["updated"] or 0):
                found[identifier] = record
    return found, {key: error for key, error in failed.items() if key not in found}
