"""The exported pages whose triage is missing or describes an older text."""

import json
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
    from tools.chatgpt.exported_pages import exported_pages
    from tools.chatgpt.is_newer import is_newer
else:
    from epoch_seconds import epoch_seconds
    from exported_pages import exported_pages
    from is_newer import is_newer


def pages_to_triage(source_dir: Path, index_path: Path) -> tuple[list[Path], set[str]]:
    """The pages to triage in name order, and the names of the triaged ones.

    Records made before 2026-12-24 do not say which copy they describe. A page
    updated after such a triage is certainly newer; a record without either time
    is taken as current, because every page triaged again costs a model call.
    """
    triaged: dict[str, float | None] = {}
    if index_path.exists():
        for line in index_path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                record = json.loads(line)
                seen = record.get("updated") or record.get("triaged_at")
                triaged[record["file"]] = epoch_seconds(seen)
    updated = {page.path.name: page.updated for page in exported_pages(source_dir)}
    current = {
        name
        for name, seen in triaged.items()
        if seen is None or not is_newer(updated.get(name), seen)
    }
    return sorted(page for page in source_dir.glob("*.md") if page.name not in current), current
