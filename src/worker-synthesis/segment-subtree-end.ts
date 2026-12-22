import type { PageSegment } from './page-segment.ts'

/** The index just past the last segment nested under the one at `index`. */
export const segmentSubtreeEnd = (
  segments: readonly PageSegment[],
  index: number,
): number => {
  const level = segments[index]?.level ?? 0
  const next = segments.findIndex(
    (segment, at) => at > index && segment.level <= level,
  )
  return next === -1 ? segments.length : next
}
