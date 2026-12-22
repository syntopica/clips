import type { PageSegment } from './page-segment.ts'

/** A page split for merging. `frontmatter` holds the lines between the `---`
 * fences, or null when the page opens with none. The first segment is always
 * the text before the first heading, even when it is empty. */
export type PageParts = {
  frontmatter: readonly string[] | null
  segments: readonly PageSegment[]
}
