"""Assemble a batch of captured articles for a full-text reading pass.

The point of capturing before classifying is that a verdict can be revisited
with the article in hand. This builds the input for that: N captures, full
extracted text, into one file a model can read in a single call.

Selection is by the latest classification verdict, so a pass can target exactly
the bucket being re-examined - "what did we reject?" is a different question
from "what did we defer?".

Usage:
    read_batch.py <bucket> <offset> <count> <output-file>

    bucket   ingest | review | rejected | unknown
    offset   how many to skip, so successive batches do not overlap

Beside the output file it leaves `<bucket>-b<n>-articles.json`, the addresses
the batch really holds. `record_reading.py` records verdicts for those alone, so
write the batch into the directory the findings go to.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

import json
import sqlite3
from typing import TYPE_CHECKING

__all__ = [
    "Path",
    "default_capture_archive",
    "json",
    "latest_verdicts",
    "main",
    "select",
    "sqlite3",
    "sys",
]


if TYPE_CHECKING:
    from tools.capture.batch_articles_path import batch_articles_path
    from tools.capture.default_capture_archive import default_capture_archive
    from tools.capture.latest_verdicts import latest_verdicts
    from tools.capture.select_batch import select_batch as select
else:
    from batch_articles_path import batch_articles_path
    from default_capture_archive import default_capture_archive
    from latest_verdicts import latest_verdicts
    from select_batch import select_batch as select

MAX_ARTICLE_CHARS = 24000
# bucket, offset, count and output file - the four operands in the usage line.
OPERAND_COUNT = 4


def main() -> int:
    """Write the selected articles, each truncated, into one file for a reading pass."""
    if len(sys.argv[1:]) != OPERAND_COUNT:
        print(__doc__)
        return 2
    bucket, offset, count, output = (
        sys.argv[1],
        int(sys.argv[2]),
        int(sys.argv[3]),
        Path(sys.argv[4]),
    )
    repo = default_capture_archive()
    chosen = select(repo, bucket, offset, count)
    parts = []
    articles = []
    without_text = 0
    for url, clip_dir in chosen:
        body_path = repo / clip_dir / "index.md"
        text = body_path.read_text(errors="ignore") if body_path.exists() else ""
        if not text.strip():
            without_text += 1
            continue
        # Truncation is per-article rather than per-batch so a long piece cannot
        # crowd out the ones after it; the opening is where a technical article
        # states what it did.
        if len(text) > MAX_ARTICLE_CHARS:
            text = text[:MAX_ARTICLE_CHARS] + "\n\n[truncated]"
        parts.append(f"===== ARTICLE {url}\n{text}")
        articles.append(url)
    listed = batch_articles_path(output.parent, bucket, offset // count + 1)
    contents = json.dumps(articles, indent=2, ensure_ascii=False) + "\n"
    findings = listed.with_name(listed.name.replace("-articles.json", "-findings.md"))
    if findings.exists() and (not listed.exists() or listed.read_text() != contents):
        print(
            f"nothing written: {findings} was made from another list of articles, and would"
            " be recorded for this one; write this batch into another directory",
            file=sys.stderr,
        )
        return 1
    listed.write_text(contents)
    output.write_text("\n\n".join(parts))
    print(f"{len(parts)} articles, {output.stat().st_size / 1e6:.1f} MB -> {output}")
    if without_text:
        print(f"  {without_text} left out: no text on disk")
    return 0


if __name__ == "__main__":
    sys.exit(main())
