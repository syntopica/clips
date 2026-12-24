/** Whether a URL is served by Medium itself, over https.
 *
 * It decides one thing: whether to attach the Chrome session cookies. A
 * member-only article returns only its intro to an anonymous fetch, verified on
 * 2026-07-29. A publication on its own domain is not included: that host is run
 * by whoever owns the domain, and the owner's session is not theirs to have.
 * `is_medium_url.py` applies the same rule at every redirect. */
export const isMediumHost = (url: string): boolean => {
  const parsed = URL.parse(url)
  if (parsed?.protocol !== 'https:') return false
  return (
    parsed.hostname === 'medium.com' || parsed.hostname.endsWith('.medium.com')
  )
}
