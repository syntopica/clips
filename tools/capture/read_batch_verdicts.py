"""The verdicts one batch of a reading pass came to."""

import json
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.capture.batch_articles_path import batch_articles_path
    from tools.capture.drops_from import drops_from
    from tools.capture.kept_from import kept_from
else:
    from batch_articles_path import batch_articles_path
    from drops_from import drops_from
    from kept_from import kept_from

UNEXPLAINED = "read in full, nothing kept (reason not recorded)"


def read_batch_verdicts(
    findings_dir: Path, bucket: str, index: int, run_name: str
) -> list[dict[str, str]]:
    """One row per article the batch really held, the ones passed on included."""
    articles = json.loads(batch_articles_path(findings_dir, bucket, index).read_text())
    kept = kept_from(findings_dir / f"{bucket}-b{index}-findings.md")
    dropped = drops_from(findings_dir / f"{bucket}-b{index}-dropped.md")
    return [
        {
            "normalized_url": url,
            "bucket": "ingest" if url in kept else "read-no-value",
            "topic": bucket,
            "reason": kept.get(url) or dropped.get(url) or UNEXPLAINED,
            "model": "gpt-5.5 high, full text",
            "classified_at": run_name,
        }
        for url in articles
    ]
