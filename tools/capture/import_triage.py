"""Import triage: extracted from classifications.py."""

import json
import re
import sys
from collections import Counter
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from tools.capture.runs_dir import runs_dir
    from tools.capture.triage_file_rows import triage_file_rows
    from tools.capture.url_index import connect
else:
    from runs_dir import runs_dir
    from triage_file_rows import triage_file_rows
    from url_index import connect

HARVEST_DATE = re.compile(r"\d{4}-\d{2}-\d{2}")


def import_triage(repo: Path, triage_dir: Path) -> None:
    """Seed a run per harvest from its triage markdown, so history is not lost.

    The triage files are the only record of how the first harvests were
    classified. Importing them means the new store starts with the decisions
    already made rather than an empty slate, and the later audit remains
    reproducible. The date is that of the harvest directory a file is in.

    Nothing is written when nothing was found: a directory that was not there
    used to replace the imported verdicts with an empty file and succeed.
    """
    connection = connect(repo)
    harvests: dict[str, list[dict[str, Any]]] = {}
    for path in sorted(triage_dir.rglob("*.md")):
        if path.name in {"README.md", "NOT-INGESTED.md"}:
            continue
        date = next((part for part in path.parts[::-1] if HARVEST_DATE.fullmatch(part)), None)
        if date is None:
            print(f"passed over {path}: not in a dated harvest directory", file=sys.stderr)
            continue
        harvests.setdefault(date, []).extend(triage_file_rows(path, date, connection))
    if not any(harvests.values()):
        sys.exit(f"no triage entries under {triage_dir}; nothing imported")
    for date, rows in harvests.items():
        if not rows:
            continue
        target = runs_dir(repo) / date
        target.mkdir(exist_ok=True)
        body = "\n".join(json.dumps(row, ensure_ascii=False) for row in rows)
        (target / "run-zero-triage-import.jsonl").write_text(body + "\n", encoding="utf-8")
        print(f"imported {len(rows)} verdicts into {date}/run-zero-triage-import.jsonl")
        for bucket, count in sorted(Counter(row["bucket"] for row in rows).items()):
            print(f"  {bucket}: {count}")
