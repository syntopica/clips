"""What earlier backfills of a clip recorded."""

import json
from pathlib import Path
from typing import Any


def recorded_assets(clip_dir: Path) -> dict[str, dict[str, Any]]:
    """The entries of `assets.json` by address; empty before the first backfill.

    A second backfill used to start from nothing and lose the address, size and
    hash of every image the first one had stored.
    """
    path = clip_dir / "assets.json"
    if not path.exists():
        return {}
    assets: dict[str, dict[str, Any]] = json.loads(path.read_text(encoding="utf-8")).get(
        "assets", {}
    )
    return assets
