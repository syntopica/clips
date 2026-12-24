import type { BodyHeader } from './body-header.ts'

/** One message and its resends: the day of the first, what it says, and the
 * address they share. */
export type BodySeries = {
  slug: string
  start: string
  textKey: BodyHeader['textKey']
  url: string
}
