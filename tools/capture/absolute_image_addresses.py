"""A page's markup with the relative addresses of its images made whole."""

import html as html_module
import re
from urllib.parse import urljoin

IMG_TAG = re.compile(r"<img\b[^>]*>", re.IGNORECASE)
IMAGE_ATTRIBUTE = re.compile(r'(\bsrc(set)?=")([^"]+)(")', re.IGNORECASE)
# The separator before a candidate, its address, and what follows up to the next
# one. `largest_srcset_candidate` says why the address may hold commas.
SRCSET_CANDIDATE = re.compile(r"([\s,]*)(\S*[^\s,])(,+|[^,]*)")
WITH_SCHEME = re.compile(r"[a-z][a-z0-9+.-]*:", re.IGNORECASE)


def absolute_image_addresses(html: str, page_url: str | None) -> str:
    """Resolve `/a.png`, `a.png` and `//host/a.png` against the address of the page.

    They used to be dropped without a word, so the clip counted as backed up.
    Without a page address only `//host/a.png` can be resolved; the others stay.
    """
    base = page_url if page_url and page_url.lower().startswith(("http://", "https://")) else None

    def resolve(address: str) -> str:
        wanted = html_module.unescape(address).strip()
        relative_to = base or ("https://" if wanted.startswith("//") else None)
        if relative_to is None or not wanted or wanted[0] == "#" or WITH_SCHEME.match(wanted):
            return address
        try:
            whole = urljoin(relative_to, wanted)
        except ValueError:
            return address
        return html_module.escape(whole.replace('"', "%22"), quote=False)

    def resolve_attribute(found: re.Match[str]) -> str:
        opening, is_set, value, closing = found.groups()
        if is_set:
            value = SRCSET_CANDIDATE.sub(lambda one: one[1] + resolve(one[2]) + one[3], value)
        else:
            value = resolve(value)
        return f"{opening}{value}{closing}"

    return IMG_TAG.sub(lambda tag: IMAGE_ATTRIBUTE.sub(resolve_attribute, tag[0]), html)
