import { findReturnedSegment } from './find-returned-segment.ts'
import { insertNewSegment } from './insert-new-segment.ts'
import { mergeLeadSegment } from './merge-lead-segment.ts'
import type { PageSegment } from './page-segment.ts'
import { writtenSegment } from './written-segment.ts'

/** The committed segments with the returned ones applied, or why they cannot
 * be. A returned segment replaces the text under the committed heading of the
 * same name and leaves its subsections alone; a heading returned with no text
 * only says where the segments after it belong; a new heading is added under
 * the returned heading above it. Nothing is ever removed, and a place that
 * would have to be guessed is refused. */
export const mergePageSegments = (
  committed: readonly PageSegment[],
  returned: readonly PageSegment[],
): PageSegment[] | string => {
  const merged = [...committed]
  const placed = new Set<PageSegment>()
  let parents: PageSegment[] = []
  for (const segment of returned) {
    if (segment.level === 0) {
      const lead = mergeLeadSegment(committed, segment)
      if (typeof lead === 'string') return lead
      merged[0] = lead
      continue
    }
    parents = parents.filter(({ level }) => level < segment.level)
    const parent = parents.at(-1)
    const found = findReturnedSegment(merged, segment, parent)
    if (typeof found === 'string') return found
    if (found !== null && placed.has(found))
      return `the heading "${segment.heading}" was returned more than once`
    const next = writtenSegment(found, segment)
    if (found === null) insertNewSegment(merged, next, parent)
    else merged[merged.indexOf(found)] = next
    placed.add(next)
    parents.push(next)
  }
  return merged
}
