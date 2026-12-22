import type { PageSegment } from './page-segment.ts'
import { segmentBody } from './segment-body.ts'

/** The text before the first heading after the returned one is applied, or why
 * it cannot be. An empty return keeps the committed text; text returned for a
 * page that opens straight with a heading has no place there. */
export const mergeLeadSegment = (
  committed: readonly PageSegment[],
  returned: PageSegment,
): PageSegment | string => {
  const lead = committed[0] ?? returned
  const body = segmentBody(returned)
  if (body === '' || body === segmentBody(lead)) return lead
  if (committed.length > 1 && segmentBody(lead) === '')
    return 'it returned text under no heading, where the page has none'
  return { ...lead, lines: [...(lead.lines[0] === '' ? [''] : []), body, ''] }
}
