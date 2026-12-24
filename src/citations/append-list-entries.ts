import { sourceEntryGroups } from './source-entry-groups.ts'

/** The raw lines of a committed frontmatter list followed by the entries a
 * rewrite added to it, indented the way the committed ones are: one list with
 * two indentations is not YAML. `valuesOf` reads what identifies an entry, so a
 * committed entry copied back in another place or style is not listed twice. */
export const appendListEntries = (
  committed: readonly string[],
  returned: readonly string[],
  valuesOf: (lines: readonly string[]) => readonly string[],
): string[] => {
  const kept = new Set(valuesOf(committed))
  const margin = committed
    .map((line) => /^(\s*)-/.exec(line)?.[1])
    .find((indent) => indent !== undefined)
  const added = sourceEntryGroups(returned)
    .filter((group) => !valuesOf(group).some((value) => kept.has(value)))
    .flatMap((group) => {
      const own = /^\s*/.exec(group[0] ?? '')?.[0] ?? ''
      return group.map((line) =>
        line.startsWith(own)
          ? `${margin ?? own}${line.slice(own.length)}`
          : line,
      )
    })
  return [...committed, ...added]
}
