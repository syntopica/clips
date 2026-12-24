/** Whether a query parameter says how a reader arrived rather than what the page
 * is. A list, because nothing in an address tells the two apart: one missing
 * here costs a second copy of an article, one wrongly here loses a page.
 * `tools/capture/is_tracking_parameter.py` holds the same names. */
export const isTrackingParameter = (name: string): boolean =>
  /^(?:utm_.*|_hs.*|mc_[ce]id|mkt_tok|[a-z]*clid|gbraid|wbraid|igsh(?:id)?|li_fat_id|_bhlid|vero_.*|oly_.*|ck_subscriber_id|ref|ref_src|ref_url|referrer|source|cmpid|smid|smtyp|trk|_ga|_gl|xtor|guccounter|guce_.*|publication_id|isfreemail|triedredirect)$/u.test(
    name.toLowerCase(),
  )
