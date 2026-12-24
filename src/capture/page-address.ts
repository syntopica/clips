import { mediumPostId } from '../harvest/newsletter/medium-post-id.ts'
import { addressSegments } from './address-segments.ts'

/** The address a captured page is known by: where a redirect ended, so a short
 * link and the article it points at are one article.
 *
 * Only when the two are shown to be one page. A login or consent page, a notice
 * that an article is gone and a front page are each one address for a whole
 * site: taken as the identity of what redirected there, the second such capture
 * was dropped as a duplicate of the first, and its address with it. So the
 * served address counts when it still carries the name the captured one gave
 * the page, when it is a Medium post, or when the captured one is a short link,
 * which gives no name. Otherwise the captured address stands, and the worst case
 * is one article saved twice. */
export const pageAddress = (captured: string, served: string): string => {
  const from = new URL(captured)
  const to = new URL(served)
  const landing = addressSegments(to)
  const interrupted = [...to.searchParams.values()].some(
    (value) => value.startsWith('/') || /^https?:\/\//iu.test(value),
  )
  const general =
    /^(?:log-?in|sign-?(?:in|up)|register|subscribe|consent|captcha|challenge|verify|blocked|error|404|(?:page-)?not-found|unavailable|home|index\.\w+)$/iu
  if (interrupted || general.test(landing.at(-1) ?? 'home')) return captured
  const names = addressSegments(from)
  const name = names.at(-1)
  const shortLink =
    from.host !== to.host &&
    from.search === '' &&
    names.every((segment) => /^\w{1,14}$/u.test(segment))
  const samePage =
    shortLink ||
    mediumPostId(to.pathname) !== null ||
    (name !== undefined && landing.includes(name))
  return samePage ? served : captured
}
