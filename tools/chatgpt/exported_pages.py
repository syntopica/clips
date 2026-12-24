"""What the export already holds."""

import re
from pathlib import Path
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from tools.chatgpt.epoch_seconds import epoch_seconds
    from tools.chatgpt.exported_page import ExportedPage
else:
    from epoch_seconds import epoch_seconds
    from exported_page import ExportedPage

CONVERSATION_ID = re.compile(r"^conversation_id: (\S+)$", re.MULTILINE)
UPDATED = re.compile(r"^updated: (\S+)$", re.MULTILINE)


def exported_pages(out: Path) -> list[ExportedPage]:
    """Every page of `out` that names a conversation, in file name order.

    Python reads them rather than grep: one conversation of this corpus carries
    NUL bytes, and grep takes its page for a binary file and skips it.
    """
    pages = []
    for path in sorted(out.glob("*.md")):
        # Only the head: a conversation can quote another page's frontmatter.
        head = path.read_text(encoding="utf-8").split("\n---\n", 1)[0]
        found = CONVERSATION_ID.search(head)
        if found:
            updated = UPDATED.search(head)
            pages.append(
                ExportedPage(path, found.group(1), epoch_seconds(updated and updated.group(1)))
            )
    return pages
