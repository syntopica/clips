import { pageSources } from '../audit/page-sources.ts'
import { numberedSourceItems } from './numbered-source-items.ts'

/** A page whose numbered `## Sources` list has an entry for every frontmatter
 * source, in the label style the list already uses.
 *
 * `[S45]` links to that section, and a synthesis appends to the frontmatter
 * without always touching the list, so on 2026-12-24 five live pages cited
 * sources their own list did not name. The url is known here, so the engine
 * writes the line rather than asking the model to. */
export const completeNumberedSources = (page: string): string => {
  const lines = page.split('\n')
  const items = numberedSourceItems(lines)
  if (items.length === 0) return page
  const listed = new Set(items.map(({ position }) => position))
  const missing = pageSources(page)
    .map((source, index) => ({ source, position: index + 1 }))
    .filter(({ position }) => !listed.has(position))
  // Last first, so an insertion never moves a line still to be used.
  for (const { source, position } of missing.toReversed()) {
    const previous = items.findLast((item) => item.position < position)
    if (previous === undefined) continue
    const { before, after, end } = previous
    lines.splice(end, 0, `${before}${String(position)}${after} ${source}`)
  }
  return lines.join('\n')
}
