"""Resolve rendered sessions under this call's configured sources root."""

from pathlib import Path

from tools.bootstrap.configured_sources_directory import configured_sources_directory


def sessions_output_directory() -> Path:
    """Keep rendered pages in the selected instance, never in the engine."""
    return configured_sources_directory() / "sessions"
