"""Which recorded verdicts a rewrite of a run file would lose."""

import json
from pathlib import Path


def verdicts_lost(target: Path, rows: list[dict[str, str]]) -> list[str]:
    """The addresses `target` has a verdict for and `rows` does not."""
    if not target.exists():
        return []
    recorded = [
        json.loads(line)["normalized_url"]
        for line in target.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    given = {row["normalized_url"] for row in rows}
    return [url for url in recorded if url not in given]
