"""Largest srcset candidate: extracted from backfill_assets.py."""

import re

# As the HTML specification splits it: a candidate starts at the next character
# that is neither white space nor a comma, and its address ends at white space.
# Image services put commas inside the address itself.
CANDIDATE = re.compile(r"[\s,]*(\S+)")
WIDTH = re.compile(r"\s*(\d+)w\s*")


def largest_srcset_candidate(srcset: str) -> str | None:
    """The highest-width URL in a srcset, or None if it holds no candidate."""
    best: tuple[int, str] | None = None
    position = 0
    while match := CANDIDATE.match(srcset, position):
        url, position = match.group(1), match.end()
        width = 0
        if url.endswith(","):
            url = url.rstrip(",")
        else:
            end = srcset.find(",", position)
            end = len(srcset) if end == -1 else end
            described = WIDTH.fullmatch(srcset[position:end])
            width = int(described.group(1)) if described else 0
            position = end
        if url and (best is None or width > best[0]):
            best = (width, url)
    return best[1] if best else None
