"""Resolve the export destination from the instance selected for this call."""

from pathlib import Path

from tools.bootstrap.configured_sources_directory import configured_sources_directory


def chatgpt_output_directory() -> Path:
    """Keep the exported pages in the selected instance, never in the engine."""
    return configured_sources_directory() / "chatgpt"
