import { daysBefore } from '../days-before.ts'
import type { HarvestedRun } from '../harvested-run.ts'
import { MISSING_BODY_DAYS } from './missing-body-days.ts'

/** Whether a run read its newsletters fully enough to move the window forward.
 * See `NEWSLETTER_SWEEP_MARKER` for what advancing it wrongly costs.
 *
 * No mail at all more often means a store that has not synced than a day
 * without newsletters, and a message without a body may still get one. */
export const completesNewsletterSweep = (
  run: Pick<HarvestedRun, 'newsletterSwept' | 'emailCount' | 'missingBodies'>,
  date: string,
): boolean =>
  run.newsletterSwept &&
  run.emailCount > 0 &&
  run.missingBodies.every((sent) => sent < daysBefore(date, MISSING_BODY_DAYS))
