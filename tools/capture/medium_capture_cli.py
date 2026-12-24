"""Where the engine's Medium capture command is."""

from pathlib import Path


def medium_capture_cli() -> Path:
    """The one path the capture tools start it by."""
    engine = Path(__file__).resolve().parents[2]
    return engine / "src/harvest/article/capture-medium-article-cli.ts"
