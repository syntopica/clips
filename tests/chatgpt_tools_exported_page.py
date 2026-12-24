"""Chatgpt tools: exported page."""

from pathlib import Path


def exported_page(
    directory: Path, name: str, conversation_id: str, updated: str | None = None
) -> None:
    """A rendered page carrying the frontmatter lines the queues match on."""
    dated = f"updated: {updated}\n" if updated else ""
    directory.mkdir(parents=True, exist_ok=True)
    (directory / name).write_text(
        f"---\ntitle: t\nconversation_id: {conversation_id}\n{dated}---\n\nbody\n", encoding="utf-8"
    )
