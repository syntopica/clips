import type { PageSegment } from './page-segment.ts'
import { segmentBody } from './segment-body.ts'

/** The segment to put on the page: the returned text under the committed
 * heading line, or the committed segment as it is when the answer returned the
 * heading alone or the same text. Always a new object, so the caller can tell
 * a section it has placed from one it has not. */
export const writtenSegment = (
  committed: PageSegment | null,
  returned: PageSegment,
): PageSegment => {
  const body = segmentBody(returned)
  if (committed !== null && (body === '' || body === segmentBody(committed)))
    return { ...committed }
  const { heading, level, lines } = committed ?? returned
  const title = lines[0] ?? ''
  return {
    heading,
    level,
    lines: body === '' ? [title, ''] : [title, '', body, ''],
  }
}
