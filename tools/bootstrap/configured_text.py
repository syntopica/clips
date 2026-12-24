"""One text setting of an instance, with its local file on top of the tracked one."""

import json
from pathlib import Path


def configured_text(data: Path, field: str) -> tuple[str, Path] | None:
    """The value of a dotted `field` and the directory of the file that set it.

    None when neither file sets it to a text with something in it. Defaults are
    the engine's business: a tool that needs one asks its loader.
    """
    found = None
    for name in ("syntopica.config.json", "syntopica.local.json"):
        path = data / name
        if name == "syntopica.local.json" and not path.exists():
            continue
        value = json.loads(path.read_text(encoding="utf-8"))
        for key in field.split("."):
            value = value.get(key) if isinstance(value, dict) else None
        if value is not None:
            found = (value, path.resolve().parent)
    if found is None or not isinstance(found[0], str) or not found[0].strip():
        return None
    return found
