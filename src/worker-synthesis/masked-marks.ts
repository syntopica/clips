import { REDACTION_MARK } from './redaction-mark.ts'

/** The mark itself, when `original` literally has one with `left` and `right`
 * characters of the surrounding text matching: an article about redaction
 * quotes it, and there it covers nothing. One side alone is not enough. All
 * three texts have their whitespace collapsed. */
export const maskedMarks = (
  original: string,
  [before, after]: readonly [string, string],
  [left, right]: readonly [number, number],
): string[] => {
  if (left === 0 || right === 0) return []
  if (before.length < left || after.length < right) return []
  const quoted = `${before.slice(-left)}${REDACTION_MARK}${after.slice(0, right)}`
  return original.includes(quoted) ? [REDACTION_MARK] : []
}
