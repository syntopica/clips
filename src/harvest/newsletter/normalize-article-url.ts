import { identityQuery } from './identity-query.ts'

/** One address for an article, whatever link led to it: the host in lower case,
 * no fragment, no slash at the end, and only the part of the query that says
 * which page it is.
 *
 * Medium stamps every digest link with `?source=email-<hash>-<send>-digest.reader`,
 * which differs per recipient and per send. Stripping that is what makes
 * deduplication work at all: 4835 links collapsed to 1462 articles across 183
 * emails (docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md:196-198).
 *
 * Stripping every query, as this did until 2026-12-24, made one page of all the
 * pages of a forum: the second one drained was dropped as a duplicate of the
 * first. Clips saved before that keep the short address, which is why
 * `clipArticleKeys` also asks for the address a clip was captured from. */
export const normalizeArticleUrl = (raw: string): string => {
  const parsed = new URL(raw.trim())
  const host = parsed.host.toLowerCase()
  const path = parsed.pathname.endsWith('/')
    ? parsed.pathname.slice(0, -1)
    : parsed.pathname
  return `${parsed.protocol}//${host}${path}${identityQuery(host, path, parsed.search)}`
}
