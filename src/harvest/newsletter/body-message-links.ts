import { bodyArticleUrl } from './body-article-url.ts'
import type { BodyHeader } from './body-header.ts'
import type { BodySeries } from './body-series.ts'
import { bodySubjectSlug } from './body-subject-slug.ts'
import { collapseWhitespace } from './collapse-whitespace.ts'
import type { DatedDigestLink } from './dated-digest-link.ts'
import { isResend } from './is-resend.ts'

/** One link per body-content message sent on `since` or later, oldest first. A
 * message sent again takes the address of the first one, so the deduplication
 * that follows sees one article.
 *
 * A second message of one day that says something else has its text in the
 * address. Without it both had one address and only one of them was offered.
 *
 * `headers` start `RESEND_DAYS` before `since`. Without those days the address
 * of a resend changes once its first message has left the window, and the
 * article is offered again. */
export const bodyMessageLinks = (
  sender: string,
  since: string,
  headers: Iterable<BodyHeader>,
): DatedDigestLink[] => {
  const known: BodySeries[] = []
  return [...headers]
    .toSorted((left, right) => left.date.localeCompare(right.date))
    .map((header) => {
      const { date, subject, textKey } = header
      const slug = bodySubjectSlug(subject)
      let series = known.find((one) => isResend(one, slug, header))
      if (series === undefined) {
        const shared = known.some(
          (one) => one.slug === slug && one.start === date,
        )
        const url = bodyArticleUrl(
          sender,
          subject,
          date,
          shared ? textKey() : null,
        )
        series = { slug, start: date, textKey, url }
        known.push(series)
      }
      return {
        url: series.url,
        title: collapseWhitespace(subject),
        headingLevel: null,
        date,
        sender,
      }
    })
    .filter((link) => link.date >= since)
}
