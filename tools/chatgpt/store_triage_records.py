"""Add verdicts to the triage index, one record per conversation."""

import json
from pathlib import Path
from typing import Any


def store_triage_records(index_path: Path, records: list[dict[str, Any]]) -> None:
    """Append the records, dropping the ones they replace.

    Where the findings of an earlier copy went (`route`) is carried over. The
    index is read again here, not at the start of the sweep: `mark.py` may have
    changed it since.
    """
    names = {record["file"] for record in records}
    lines = index_path.read_text(encoding="utf-8").splitlines() if index_path.exists() else []
    kept: list[str] = []
    routes: dict[str, str] = {}
    for line in lines:
        held = json.loads(line) if line.strip() else {}
        if held.get("file") not in names:
            kept.append(line)
        elif held.get("route"):
            routes[held["file"]] = held["route"]
    added = [
        json.dumps(
            {**record, "route": routes[record["file"]]} if record["file"] in routes else record,
            ensure_ascii=False,
        )
        for record in records
    ]
    if len(kept) == len(lines):
        with index_path.open("a", encoding="utf-8") as index:
            index.write("".join(line + "\n" for line in added))
        return
    # Beside the index and renamed over it: an interrupted write loses nothing.
    partial = index_path.with_name(index_path.name + ".partial")
    partial.write_text("".join(line + "\n" for line in [*kept, *added]), encoding="utf-8")
    partial.replace(index_path)
