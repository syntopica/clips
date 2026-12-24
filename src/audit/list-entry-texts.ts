/** The text of every entry in the raw lines of a frontmatter list.
 *
 * A continuation line - indented, no dash - folds into the entry above it, the
 * way YAML reads a plain scalar. Without that an entry long enough to wrap
 * would be reported truncated at its first line, and a check that quietly
 * shortens what it reports is worse than one that reports nothing. A comment is
 * no part of any entry. */
export const listEntryTexts = (lines: readonly string[]): string[] => {
  const entries: string[] = []
  for (const line of lines) {
    if (/^\s*#/.test(line)) continue
    const entry = /^\s*-\s*(\S.*)$/.exec(line)?.[1]?.trimEnd()
    if (entry !== undefined) {
      entries.push(entry)
      continue
    }
    const continuation = /^\s+(\S.*)$/.exec(line)?.[1]?.trimEnd()
    const previous = entries.at(-1)
    if (continuation !== undefined && previous !== undefined)
      entries[entries.length - 1] = `${previous} ${continuation}`
  }
  return entries
}
