import { daysBefore } from '../days-before.ts'
import { bodySubjectSlug } from '../newsletter/body-subject-slug.ts'
import { RESEND_DAYS } from '../newsletter/resend-days.ts'
import type { BodyArticleLocation } from './body-article-location.ts'

/** Whether a message is the one an address names, or a resend of it. An address
 * from before the day was part of it matches any message with the subject. */
export const matchesBodyArticle = (
  { slug, date }: BodyArticleLocation,
  subject: string,
  sent: string,
): boolean =>
  bodySubjectSlug(subject) === slug &&
  (date === null || (sent >= date && sent <= daysBefore(date, -RESEND_DAYS)))
