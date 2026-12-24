import { endOfJsonString } from './end-of-json-string.ts'

/** The index just past the object that opens at `openIndex`, or null when its
 * braces never balance. Strings are skipped whole, so a brace inside a page
 * title cannot unbalance the scan. */
export const endOfJsonObject = (
  text: string,
  openIndex: number,
): number | null => {
  let depth = 0
  for (let index = openIndex; index < text.length; index += 1) {
    const character = text[index]
    if (character === '"') index = endOfJsonString(text, index) - 1
    else if (character === '{') depth += 1
    else if (character === '}') {
      depth -= 1
      if (depth === 0) return index + 1
    }
  }
  return null
}
