import { daysBefore } from '../days-before.ts'
import { bodyArticleUrl } from './body-article-url.ts'
import type { BodyHeader } from './body-header.ts'
import { bodySubjectSlug } from './body-subject-slug.ts'
import { collapseWhitespace } from './collapse-whitespace.ts'
import type { DatedDigestLink } from './dated-digest-link.ts'
import { RESEND_DAYS } from './resend-days.ts'

/** One link per body-content message, oldest first. A message sent again within
 * `RESEND_DAYS` takes the address of the first one, so the deduplication that
 * follows sees one article. */
export const bodyMessageLinks = (
  sender: string,
  headers: Iterable<BodyHeader>,
): DatedDigestLink[] => {
  const firstOfSeries = new Map<string, string>()
  return [...headers]
    .toSorted((left, right) => left.date.localeCompare(right.date))
    .map(({ date, subject }) => {
      const slug = bodySubjectSlug(subject)
      const first = firstOfSeries.get(slug)
      const resent =
        first !== undefined && date <= daysBefore(first, -RESEND_DAYS)
      const start = resent ? first : date
      firstOfSeries.set(slug, start)
      return {
        url: bodyArticleUrl(sender, subject, start),
        title: collapseWhitespace(subject),
        headingLevel: null,
        date,
        sender,
      }
    })
}
