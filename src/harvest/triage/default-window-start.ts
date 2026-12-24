import { daysBefore } from '../days-before.ts'
import { NEWSLETTER_BACKFILL_DAYS } from './newsletter-backfill-days.ts'

/** The floor a sweep reads from when no previous newsletter run is on disk:
 * `NEWSLETTER_BACKFILL_DAYS` before the run date. */
export const defaultWindowStart = (before: string): string =>
  daysBefore(before, NEWSLETTER_BACKFILL_DAYS)
