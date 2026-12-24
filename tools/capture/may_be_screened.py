"""Whether a clip may be shown to a model that serves the whole corpus."""

from typing import Any

SENSITIVE_TAGS = frozenset({"finance", "client", "legal", "credentials"})


def may_be_screened(metadata: dict[str, Any], domains: list[str]) -> bool:
    """The rules of `src/routing/route-clip.ts`: public, and nothing sensitive about it.

    Screening runs before ingest, so a clip those rules would keep from the
    synthesis model was already with an outside one by the time they were asked.
    """
    site = str(metadata.get("site") or "").strip().lower()
    tags = {str(tag).lower() for tag in metadata.get("tags") or []}
    return (
        metadata.get("sensitivity") == "public"
        and not any(site == domain or site.endswith(f".{domain}") for domain in domains)
        and not tags & SENSITIVE_TAGS
    )
