import type { PageSegment } from './page-segment.ts'

/** The text under a segment's heading, without its blank edges. */
export const segmentBody = ({ level, lines }: PageSegment): string =>
  lines
    .slice(level === 0 ? 0 : 1)
    .join('\n')
    .replace(/^(?:[ \t]*\n)+/u, '')
    .trimEnd()
