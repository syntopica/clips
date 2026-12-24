import type { BodyHeader } from './body-header.ts'

/** One message and its resends: the day of the first, which is the day in the
 * address they share, and what the first says. */
export type BodySeries = {
  slug: string
  start: string
  textKey: BodyHeader['textKey']
}
