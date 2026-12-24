/** How long an article the classifier gives no verdict for holds the sweep
 * window back, from the first run that listed it. A classifier that is out of
 * quota comes back within days; one article it never answers for must not make
 * every later run read all mail since. */
export const UNANSWERED_DAYS = 7
