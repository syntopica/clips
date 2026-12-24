"""The other pages a session has under another name."""

from pathlib import Path


def pages_of_session(page: Path, sid: str) -> list[Path]:
    """Pages beside `page` that name the same session in their frontmatter.

    Until 2026-12-24 a Codex subagent's log was written under the id of the
    session that started it. Such a page has the subagent's title and words and
    the other session's id, and nothing writes to it any more. The id ends the
    file name too, so only those files are read.
    """
    ending = f"-{sid.replace('-', '')[-8:]}.md"
    return [
        other
        for other in sorted(page.parent.glob(f"*{ending}"))
        if other != page
        and f"\nsession_id: {sid}\n"
        in other.read_text(encoding="utf-8").split("\n---\n", 1)[0] + "\n"
    ]
