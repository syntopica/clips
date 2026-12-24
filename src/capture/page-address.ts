/** The address a captured page is known by: where a redirect ended, so a short
 * link and the article it points at are one article.
 *
 * Except when the redirect ended on something that is not the page. A login or
 * consent page carries the address it interrupted in its query, and a removed
 * article often lands on the site's front page. Both would give every capture
 * from that site one shared identity, and the second one would be dropped as a
 * duplicate, so the captured address stands. */
export const pageAddress = (captured: string, served: string): string => {
  const from = new URL(captured)
  const to = new URL(served)
  if (to.pathname === '/' && from.pathname !== '/') return captured
  const interrupted = [...to.searchParams.values()].some(
    (value) => value.startsWith('/') || /^https?:\/\//iu.test(value),
  )
  return interrupted ? captured : served
}
