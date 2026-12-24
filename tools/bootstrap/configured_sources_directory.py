"""Resolve `brain.sources` of the instance selected for this call."""

import os
from pathlib import Path

from tools.bootstrap.configured_text import configured_text


def configured_sources_directory() -> Path:
    """The sources directory, or a ValueError naming what the instance lacks.

    No engine-relative default: after the engine was split out, one found
    nothing and Git still reported success.
    """
    selected = os.environ.get("SYNTOPICA_DATA", "")
    data = Path(selected)
    if not selected or not (data / "syntopica.config.json").is_file():
        raise ValueError("SYNTOPICA_DATA must name a directory containing syntopica.config.json")
    try:
        sources = configured_text(data, "brain.sources")
    except (OSError, ValueError):
        sources = None
    if sources is None:
        raise ValueError(
            "SYNTOPICA_DATA/syntopica.config.json must define brain.sources "
            "as a non-empty string in valid JSON"
        )
    value, directory = sources
    return directory / value
