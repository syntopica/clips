"""Exit 0 when a verdict file answers exactly the ids of its batch.

Usage: batch_is_judged.py <batch.txt> <verdicts.json>

The model can leave an entry out. The pass used to skip every batch whose
verdict file was not empty, so running it again changed nothing until somebody
deleted that file by hand.
"""

import json
import re
import sys
from pathlib import Path

BATCH_ID = re.compile(r"^### (\S+)\nTITLE: ", re.MULTILINE)


def batch_is_judged(batch: Path, verdicts: Path) -> bool:
    """Whether every id of the batch, and no other, has a verdict."""
    try:
        answered = {row["id"] for row in json.loads(verdicts.read_text())["verdicts"]}
    except (OSError, ValueError, KeyError, TypeError):
        return False
    return answered == set(BATCH_ID.findall(batch.read_text()))


if __name__ == "__main__":
    sys.exit(0 if batch_is_judged(Path(sys.argv[1]), Path(sys.argv[2])) else 1)
