import { isHarvestDate } from '../is-harvest-date.ts'
import type { BodyArticleLocation } from './body-article-location.ts'

/** The sender and subject slug back out of a
 * `vexa://<domain>/<local>/<slug>/<date>` identity, or null when the URL is not one -
 * a malformed identity fails one article with a readable reason, not the
 * batch.
 *
 * Parsed with the same WHATWG rules that built it: the sender's domain is the
 * host, its local part is the first path segment (percent-encoded, because a
 * `@` in the authority would read as userinfo), the slug the second and the
 * day the third, which older identities do not have. A fourth starts the text
 * key of a later message of that day. */
export const parseBodyArticleUrl = (
  url: string,
): BodyArticleLocation | null => {
  const parsed = URL.parse(url)
  if (parsed === null || parsed.protocol !== 'vexa:' || parsed.hostname === '')
    return null
  const [local, slug, date, text = null] = parsed.pathname
    .replace(/^\//u, '')
    .split('/')
  if (!local || !slug) return null
  return {
    sender: `${decodeURIComponent(local)}@${parsed.hostname}`,
    slug,
    date: date !== undefined && isHarvestDate(date) ? date : null,
    text,
  }
}
