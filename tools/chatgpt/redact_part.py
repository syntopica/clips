"""Mask the credentials of one downloaded part, in place."""

from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.redact_tokens import redact_tokens
else:
    from redact_tokens import redact_tokens


def redact_part(part: Path) -> None:
    """Rewrite the part before anything is rendered, committed or kept from it."""
    text = part.read_text(encoding="utf-8")
    clean = redact_tokens(text)
    if clean == text:
        return
    # A crash halfway must not truncate the only copy of the download.
    pending = part.with_suffix(".redacting")
    pending.write_text(clean, encoding="utf-8")
    pending.replace(part)
