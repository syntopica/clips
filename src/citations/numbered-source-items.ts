import { numberedSourceItemAt } from './numbered-source-item-at.ts'
import type { NumberedSourceItem } from './numbered-source-item.ts'
import { sourceListItemLines } from './source-list-item-lines.ts'

/** The items of a page's `## Sources` list when it is a numbered copy of the
 * frontmatter: every item labelled, in ascending order from `S1`. Empty for any
 * other list.
 *
 * Measured on the live wiki 2026-12-24: 12 of the 14 pages with labels are
 * copies this accepts, and the two it refuses label only some of their sources
 * by hand, so filling those would undo a choice. */
export const numberedSourceItems = (
  lines: readonly string[],
): readonly NumberedSourceItem[] => {
  const starts = sourceListItemLines(lines)
  const items = starts
    .map((index) => numberedSourceItemAt(lines, index))
    .filter((item) => item !== null)
  const numbered =
    items.length === starts.length &&
    items[0]?.position === 1 &&
    items.every(
      ({ position }, index) => position > (items[index - 1]?.position ?? 0),
    )
  return numbered ? items : []
}
