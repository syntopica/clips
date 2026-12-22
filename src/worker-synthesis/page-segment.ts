/** One heading of a page and the text under it, up to the next heading of any
 * level. The text before the first heading is a segment with level 0 and an
 * empty heading. */
export type PageSegment = {
  heading: string
  level: number
  lines: readonly string[]
}
