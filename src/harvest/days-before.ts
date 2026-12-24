import { harvestDate } from './harvest-date.ts'

/** The `YYYY-MM-DD` that many days before another, in UTC like every other date
 * this lane handles. A negative count goes forward. */
export const daysBefore = (date: string, days: number): string =>
  harvestDate(
    new Date(Date.parse(`${date}T00:00:00Z`) - days * 24 * 60 * 60 * 1000),
  )
