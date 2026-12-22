import { frontmatterEntries } from './frontmatter-entries.ts'

/** The returned frontmatter, plus every committed key it left out. An answer
 * that carries no frontmatter leaves the committed one as it is. */
export const mergeFrontmatter = (
  committed: readonly string[] | null,
  returned: readonly string[] | null,
): readonly string[] | null => {
  if (returned === null) return committed
  if (committed === null) return returned
  const named = frontmatterEntries(returned)
  const kept = [...frontmatterEntries(committed)]
    .filter(([key]) => !named.has(key))
    .flatMap(([, lines]) => lines)
  return [...returned, ...kept]
}
