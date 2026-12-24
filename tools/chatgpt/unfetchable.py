"""The conversations of the account that the service will not hand over."""

import json
from pathlib import Path
from typing import Any

UNFETCHABLE_FILE = "unfetchable.json"


def unfetchable(out: Path) -> dict[str, dict[str, Any]]:
    """What is recorded per conversation id: `reason`, `failures`, `gave_up`.

    Kept beside the raw trees, which stay on this machine: it describes this
    machine's attempts and is not part of the export.
    """
    path = out / "raw" / UNFETCHABLE_FILE
    if not path.is_file():
        return {}
    recorded: dict[str, dict[str, Any]] = json.loads(path.read_text(encoding="utf-8"))
    return recorded
