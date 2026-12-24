import { daysBefore } from '../days-before.ts'
import { parseBodyArticleUrl } from '../promote/parse-body-article-url.ts'
import { articleKey } from './article-key.ts'
import { RESEND_DAYS } from './resend-days.ts'
import { UNDATED_BODY_IDENTITY_UNTIL } from './undated-body-identity-until.ts'

/** Whether an article is among `keys`, under the address it has now or the one
 * without a date that email articles used to have. The old address counts only
 * for messages of its time: it names a subject, and a newsletter that repeats
 * its subject every week would otherwise never be offered again.
 *
 * An email article is also known by the days just before its own: once the first
 * message of a series of resends has left the window, the next one gives the
 * series its day. */
export const isKnownArticle = (
  url: string,
  keys: ReadonlySet<string>,
): boolean => {
  if (keys.has(articleKey(url))) return true
  const date = parseBodyArticleUrl(url)?.date ?? null
  if (date === null) return false
  const undated = url.slice(0, url.lastIndexOf('/'))
  for (let days = 1; days <= RESEND_DAYS; days += 1)
    if (keys.has(`${undated}/${daysBefore(date, days)}`)) return true
  return date < UNDATED_BODY_IDENTITY_UNTIL && keys.has(undated)
}
