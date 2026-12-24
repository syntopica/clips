/** A time as ChatGPT writes it, a number or an ISO string, in epoch seconds.
 * Null when there is none. A string without an offset is UTC, not local. */
export function epochSeconds(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  if (Number.isFinite(number)) return number > 0 ? number : null
  const text = String(value)
  const hasOffset = /(?:Z|[+-]\d\d:?\d\d)$/i.test(text)
  const parsed = Date.parse(hasOffset ? text : text + 'Z')
  return Number.isNaN(parsed) ? null : parsed / 1000
}
