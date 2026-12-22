import type { PageSegment } from './page-segment.ts'
import { segmentSubtreeEnd } from './segment-subtree-end.ts'

/** The section of the page a returned one names, null when it is new, or why
 * its place would be a guess: a heading the page has twice, one it holds under
 * another parent, or a new subsection with no parent named. */
export const findReturnedSegment = (
  segments: readonly PageSegment[],
  returned: PageSegment,
  parent: PageSegment | undefined,
): PageSegment | string | null => {
  const { heading, level } = returned
  const start = parent === undefined ? 0 : segments.indexOf(parent)
  const end = segmentSubtreeEnd(segments, start)
  const isSame = (segment: PageSegment): boolean =>
    segment.level > 0 && segment.heading === heading
  const matches = segments.slice(start + 1, end).filter(isSame)
  if (matches.length > 1)
    return `the heading "${heading}" names more than one section`
  if (matches[0] !== undefined) return matches[0]
  if (segments.some(isSame))
    return `the page holds "${heading}" under another section`
  const levels = segments.slice(1).map((segment) => segment.level)
  if (parent === undefined && level > Math.max(2, Math.min(...levels)))
    return `the new subsection "${heading}" names no section it belongs to`
  return null
}
