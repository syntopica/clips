import { collapseWhitespace } from './collapse-whitespace.ts'
import { maskedWord } from './masked-word.ts'
import { maskedYear } from './masked-year.ts'
import { REDACTION_MARK } from './redaction-mark.ts'

/** A returned page with the transport's redaction marks turned back into the
 * text they covered, or null when one cannot be.
 *
 * Measured 2026-12-22: a model copying a page back returned
 * `claude-code-in-[REDACTED]` for a source url ending in 2026. The append-only
 * repair then kept the real entry and added the masked one as a new source,
 * which moved the number of the clip's own, and other pages lost years from
 * their prose.
 *
 * A committed page is the wiki's own text, so whatever it held comes back. The
 * clip is a capture that may hold a real code, so from it only a year does. */
export const restoreMaskedText = (
  returned: string,
  committed: string,
  clipText: string,
): string | null => {
  const [first = '', ...rest] = returned.split(REDACTION_MARK)
  const page = collapseWhitespace(committed)
  const clip = collapseWhitespace(clipText)
  let text = first
  for (const after of rest) {
    const context = [
      collapseWhitespace(text),
      collapseWhitespace(after),
    ] as const
    const value =
      maskedWord(page, ...context) ??
      maskedYear(page, ...context) ??
      maskedYear(clip, ...context)
    if (value === null) return null
    text += value + after
  }
  return text
}
