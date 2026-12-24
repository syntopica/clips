import type { BodyMessage } from './body-message.ts'

/** A row of `VEXA_BODY_MESSAGE_QUERY`, or null when a column is not text. */
export const bodyMessageOfRow = (
  row: Record<string, unknown>,
): BodyMessage | null => {
  const { id, subject, date } = row
  return typeof id === 'string' &&
    typeof subject === 'string' &&
    typeof date === 'string'
    ? { id, subject, date: date.slice(0, 10) }
    : null
}
