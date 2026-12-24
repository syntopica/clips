import { MASK_CONTEXT_LENGTH } from './mask-context-length.ts'
import { MASK_CONTEXT_STEPS } from './mask-context-steps.ts'
import { maskedMarks } from './masked-marks.ts'
import { maskedWords } from './masked-words.ts'
import { maskedYears } from './masked-years.ts'
import { onlyValue } from './only-value.ts'

/** What a mark covered, by the longest surrounding text that finds anything,
 * or null when nothing does or the page and the clip disagree at that length.
 *
 * Both texts are asked at every length: asking the page first with every
 * window let a one-sided match there beat an exact one in the clip. A word of
 * any kind comes back only from the page; the clip may hold a real code. A mark
 * either text literally has stands for itself. */
export const maskedValue = (
  page: string,
  clip: string,
  context: readonly [string, string],
): string | null => {
  for (const windows of MASK_CONTEXT_STEPS) {
    const found = windows.flatMap((window) => [
      ...maskedYears(page, context, window),
      ...maskedYears(clip, context, window),
      ...maskedMarks(page, context, window),
      ...maskedMarks(clip, context, window),
      ...(window.every((length) => length === MASK_CONTEXT_LENGTH)
        ? maskedWords(page, context)
        : []),
    ])
    if (found.length > 0) return onlyValue(found)
  }
  return null
}
