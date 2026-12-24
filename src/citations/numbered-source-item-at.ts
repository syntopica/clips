import { LABELLED_SOURCE_ITEM_PATTERN } from './labelled-source-item-pattern.ts'
import type { NumberedSourceItem } from './numbered-source-item.ts'

/** The labelled item opening on this line, with the indented lines that
 * continue it, or null when the item carries no label. */
export const numberedSourceItemAt = (
  lines: readonly string[],
  index: number,
): NumberedSourceItem | null => {
  const match = LABELLED_SOURCE_ITEM_PATTERN.exec(lines[index] ?? '')
  if (match === null) return null
  const [, before = '', number, after = ''] = match
  let end = index + 1
  while (/^\s+\S/u.test(lines[end] ?? '')) end += 1
  return { position: Number(number), end, before, after }
}
