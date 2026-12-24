"""A page's markup with its fetched images pointing at the local copies."""

import html as html_module
import re


def with_local_images(html: str, files: dict[str, str]) -> str:
    """Replace each address of `files` by its file, in one pass.

    The longest address first, and only where the address ends: replacing
    `a.png` everywhere also changed the beginning of `a.png?w=800`. Both the raw
    and the escaped form count, because a page can carry either.
    """
    forms = {}
    for url, file in files.items():
        forms[html_module.escape(url, quote=False)] = file
        forms[url] = file
    if not forms:
        return html
    longest_first = sorted(forms, key=len, reverse=True)
    pattern = "|".join(re.escape(form) for form in longest_first)
    return re.sub(rf"(?:{pattern})(?=[\s\"'<>)]|,\s|$)", lambda found: forms[found[0]], html)
