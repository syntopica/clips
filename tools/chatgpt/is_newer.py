"""Whether the account has more of a conversation than the export."""

# The same instant reaches us as a float and as text, and rounds differently.
ROUNDING_SECONDS = 1


def is_newer(live: float | None, exported: float | None) -> bool:
    """True when a conversation changed after its exported copy was made.

    Without a live time nothing says it changed; without an exported one nothing
    says how old the copy is, so it counts as old.
    """
    if live is None:
        return False
    return exported is None or live > exported + ROUNDING_SECONDS
