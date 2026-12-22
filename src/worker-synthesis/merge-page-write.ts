import { mergeFrontmatter } from './merge-frontmatter.ts'
import { mergePageSegments } from './merge-page-segments.ts'
import type { MergedPage } from './merged-page.ts'
import { splitPageParts } from './split-page-parts.ts'

/** A committed page with the parts the model returned applied to it. `refused`
 * is why they could not be.
 *
 * The model used to return the whole page, and measured 2026-12-22 the ones
 * answering this lane dropped a section while copying a long page back often
 * enough to park 20 clips, with the one retry rarely helping. The prompt now
 * asks for only the parts that change, so a part left out is one the model
 * chose not to touch, and it stays. A page returned whole still merges to
 * itself. */
export const mergePageWrite = (
  committed: string,
  returned: string,
): MergedPage => {
  const before = splitPageParts(committed)
  const after = splitPageParts(returned)
  const segments = mergePageSegments(before.segments, after.segments)
  if (typeof segments === 'string') return { refused: segments }
  const frontmatter = mergeFrontmatter(before.frontmatter, after.frontmatter)
  const head = frontmatter === null ? [] : ['---', ...frontmatter, '---']
  const body = segments.flatMap(({ lines }) => lines)
  return { content: `${[...head, ...body].join('\n').trimEnd()}\n` }
}
