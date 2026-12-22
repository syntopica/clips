import type { PageSegment } from './page-segment.ts'

/** Where a new section goes among segments `start` to `end`: last, but ahead
 * of the closing link lists and of `## Contested`, which the supersession rule
 * keeps at the end of the page. */
export const newSegmentIndex = (
  segments: readonly PageSegment[],
  start: number,
  end: number,
  added: PageSegment,
): number => {
  if (/^contested\b/iu.test(added.heading)) return end
  let index = end
  for (let at = end - 1; at > start; at -= 1) {
    const segment = segments[at]
    if (segment === undefined || segment.level < added.level) break
    if (segment.level > added.level) continue
    if (!/^(?:contested|related|see also)\b/iu.test(segment.heading)) break
    index = at
  }
  return index
}
