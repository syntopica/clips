"""Turn a full-text reading pass into a classification run, drops included.

The first sweep recorded only what it kept. That is the same asymmetry the
capture redesign exists to remove: a decision you cannot inspect later is a
decision you have to make again. In a discovery phase it is worse than useless,
because the interesting question is not "what did we take" but "what did we
pass on, and was that right".

A verdict is recorded only for an address on the list `read_batch.py` left beside
the batch, `<bucket>-b<n>-articles.json`. Selecting the batch again used to stand
in for that list, and it named articles nobody had read: the ones without text,
and, after any change to the bucket, whichever had moved into those positions.
This writes both sets into a dated classification run, where every other verdict
already lives.

    kept    -> bucket "ingest",  reason from the findings file
    dropped -> bucket "read-no-value", reason from the reasons file if one
               exists, otherwise recorded as unexplained so the gap is visible
               rather than silent.

Usage:
    record_reading.py <source-bucket> <findings-dir> <run-name>

The findings directory holds, per batch, the articles list, the findings
(`<bucket>-b<n>-findings.md`) and optionally `<bucket>-b<n>-dropped.md`.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.batch_articles_path import batch_articles_path
    from tools.capture.default_capture_archive import default_capture_archive
    from tools.capture.drops_from import drops_from
    from tools.capture.kept_from import kept_from
    from tools.capture.read_batch_verdicts import UNEXPLAINED, read_batch_verdicts
    from tools.capture.verdicts_lost import verdicts_lost
else:
    from batch_articles_path import batch_articles_path
    from default_capture_archive import default_capture_archive
    from drops_from import drops_from
    from kept_from import kept_from
    from read_batch_verdicts import UNEXPLAINED, read_batch_verdicts
    from verdicts_lost import verdicts_lost

__all__ = [
    "Path",
    "default_capture_archive",
    "drops_from",
    "json",
    "kept_from",
    "main",
    "sys",
]

import json
import re

# source bucket, findings directory and run name - the usage line's three.
OPERAND_COUNT = 3


def main() -> int:
    """Turn a reading pass's findings files into one classification run, drops included."""
    if len(sys.argv[1:]) != OPERAND_COUNT:
        print(__doc__)
        return 2
    bucket, findings_dir, run_name = (sys.argv[1], Path(sys.argv[2]), sys.argv[3])
    findings_name = re.compile(re.escape(bucket) + r"-b(\d+)-findings\.md")
    batches = sorted(
        int(found.group(1))
        for path in findings_dir.iterdir()
        if (found := findings_name.fullmatch(path.name))
    )
    unlisted = [
        path.name
        for index in batches
        if not (path := batch_articles_path(findings_dir, bucket, index)).exists()
    ]
    if not batches or unlisted:
        missing = ", ".join(unlisted) or f"{bucket}-b<n>-findings.md"
        print(f"nothing recorded: {findings_dir} has no {missing}", file=sys.stderr)
        return 1
    rows = [
        row
        for index in batches
        for row in read_batch_verdicts(findings_dir, bucket, index, run_name)
    ]
    target = (
        default_capture_archive() / "classifications" / run_name / f"full-text-read-{bucket}.jsonl"
    )
    if lost := verdicts_lost(target, rows):
        print(
            f"nothing recorded: {target} has verdicts for {len(lost)} article(s) this pass"
            f" does not cover, {lost[0]} first; record it under another run name",
            file=sys.stderr,
        )
        return 1
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text("".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows))
    kept_count = sum(1 for row in rows if row["bucket"] == "ingest")
    print(f"{len(rows)} verdicts: {kept_count} kept, {len(rows) - kept_count} dropped")
    unexplained = sum(1 for row in rows if row["reason"] == UNEXPLAINED)
    if unexplained:
        print(f"  {unexplained} drops carry no recorded reason")
    return 0


if __name__ == "__main__":
    sys.exit(main())
