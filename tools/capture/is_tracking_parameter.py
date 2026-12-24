"""Which query parameters say how a reader arrived, not what the page is."""

import re

TRACKING = re.compile(
    r"utm_.*|_hs.*|mc_[ce]id|mkt_tok|[a-z]*clid|gbraid|wbraid|igsh(?:id)?|li_fat_id|_bhlid"
    r"|vero_.*|oly_.*|ck_subscriber_id|ref|ref_src|ref_url|referrer|source|cmpid|smid|smtyp"
    r"|trk|_ga|_gl|xtor|guccounter|guce_.*|publication_id|isfreemail|triedredirect"
)


def is_tracking_parameter(name: str) -> bool:
    """The names in `src/harvest/newsletter/is-tracking-parameter.ts`, and its reason."""
    return TRACKING.fullmatch(name.lower()) is not None
