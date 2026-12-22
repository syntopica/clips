/** Frontmatter lines grouped by top-level key: the key's own line and the
 * indented lines that belong to it. Structural, not a YAML parse, for the
 * reason `frontmatterListLines` gives. */
export const frontmatterEntries = (
  lines: readonly string[],
): Map<string, string[]> => {
  const entries = new Map<string, string[]>()
  let current: string[] = []
  for (const line of lines) {
    const key = /^([^\s:#-][^:]*):/u.exec(line)?.[1]
    if (key !== undefined) {
      current = []
      entries.set(key, current)
    }
    current.push(line)
  }
  return entries
}
