"""The page a session already has, when this conversion may write over it."""

import re
from pathlib import Path

CREATED = re.compile(r"^created: (\S+)$", re.MULTILINE)
MESSAGES = re.compile(r"^messages: (\d+)$", re.MULTILINE)


def earlier_page(pages: list[Path], title_line: str, messages: int) -> tuple[Path, str] | None:
    """The oldest of the pages of a session and its creation time, or None.

    Antigravity records no creation time, so its pages carry the day the database
    last changed, and a session continued on another day got a second page. A page
    with another title can be the wrong session's (see `pages_of_session`), and
    one with more messages holds text this log has lost: both are left alone.
    """
    for page in sorted(pages):
        head = page.read_text(encoding="utf-8").split("\n---\n", 1)[0]
        created, count = CREATED.search(head), MESSAGES.search(head)
        if title_line in head.split("\n") and created and count and int(count[1]) <= messages:
            return page, created[1]
    return None
