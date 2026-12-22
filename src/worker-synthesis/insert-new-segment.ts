import { newSegmentIndex } from './new-segment-index.ts'
import type { PageSegment } from './page-segment.ts'
import { segmentSubtreeEnd } from './segment-subtree-end.ts'

/** Adds a section the page does not have, under its parent when one was named. */
export const insertNewSegment = (
  segments: PageSegment[],
  added: PageSegment,
  parent: PageSegment | undefined,
): void => {
  const start = parent === undefined ? 0 : segments.indexOf(parent)
  const end = segmentSubtreeEnd(segments, start)
  segments.splice(newSegmentIndex(segments, start, end, added), 0, added)
}
