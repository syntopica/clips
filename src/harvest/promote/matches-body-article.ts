import { bodySubjectSlug } from '../newsletter/body-subject-slug.ts'
import type { BodyArticleLocation } from './body-article-location.ts'

/** Whether a message is the one an address names. The day in the address is that
 * of a message the sweep read, and a later one with the same subject can be the
 * next issue. An address from before the day was part of it matches any message
 * with the subject. */
export const matchesBodyArticle = (
  { slug, date }: BodyArticleLocation,
  subject: string,
  sent: string,
): boolean =>
  bodySubjectSlug(subject) === slug && (date === null || sent === date)
