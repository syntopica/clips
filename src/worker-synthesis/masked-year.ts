import { MASK_CONTEXT_WINDOWS } from './mask-context-windows.ts'
import { onlyValue } from './only-value.ts'

/** The year `original` has where the masked text has a mark, by the first
 * window of surrounding text that finds one. All three texts have their
 * whitespace collapsed. */
export const maskedYear = (
  original: string,
  before: string,
  after: string,
): string | null => {
  const years = [...original.matchAll(/(?<!\d)(?:19|20)\d\d(?!\d)/gu)]
  for (const [left, right] of MASK_CONTEXT_WINDOWS) {
    if (before.length < left || after.length < right) continue
    const head = before.slice(before.length - left)
    const tail = after.slice(0, right)
    const found = years
      .filter(
        ({ index }) =>
          original.slice(0, index).endsWith(head) &&
          original.startsWith(tail, index + 4),
      )
      .map(([year]) => year)
    if (found.length > 0) return onlyValue(found)
  }
  return null
}
