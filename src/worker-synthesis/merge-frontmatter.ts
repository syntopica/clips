import { frontmatterEntries } from './frontmatter-entries.ts'
import { keepContradictions } from './keep-contradictions.ts'

/** The returned frontmatter, plus every committed key it left out. An answer
 * that carries no frontmatter leaves the committed one as it is, and one that
 * names `contradictions` adds to the committed ones. */
export const mergeFrontmatter = (
  committed: readonly string[] | null,
  returned: readonly string[] | null,
): readonly string[] | null => {
  if (returned === null) return committed
  if (committed === null) return returned
  const named = frontmatterEntries(returned)
  const before = frontmatterEntries(committed)
  const recorded = before.get('contradictions')
  const added = named.get('contradictions')
  if (recorded !== undefined && added !== undefined && recorded.length > 1)
    named.set('contradictions', keepContradictions(recorded, added))
  for (const [key, lines] of before) if (!named.has(key)) named.set(key, lines)
  return [...named.values()].flat()
}
