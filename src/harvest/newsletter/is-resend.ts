import { daysBefore } from '../days-before.ts'
import type { BodyHeader } from './body-header.ts'
import type { BodySeries } from './body-series.ts'
import { RESEND_DAYS } from './resend-days.ts'

/** Whether a message is one of a series sent again: the same subject within
 * `RESEND_DAYS` of the first, and the same text. The subject alone joined the
 * issues of a daily newsletter that never changes it, and an issue lost costs
 * more than a duplicate, so a text that cannot be read is not a resend. */
export const isResend = (
  series: BodySeries,
  slug: string,
  { date, textKey }: BodyHeader,
): boolean => {
  if (series.slug !== slug || date > daysBefore(series.start, -RESEND_DAYS))
    return false
  const first = series.textKey()
  return first !== null && first === textKey()
}
