import { flowListItems } from './flow-list-items.ts'

/** The entry lines of one frontmatter list, given the key's own line and those
 * under it. A list written `[a, b]` comes back one entry a line, because every
 * reader here looks for dashes: read as it stands it has no entries, and a page
 * that committed its sources that way lost them all.
 *
 * A sentence on the key's own line, or as a `>` or `|` block under it, is one
 * entry for the same reason. */
export const blockListLines = (
  key: string,
  rest: readonly string[],
): string[] => {
  const head = key.replace(/^[^:]*:/u, '').trim()
  const written = [head, ...rest].join(' ').trim()
  if (written.startsWith('['))
    return flowListItems(written).map((item) => `  - ${item}`)
  const empty = /^(?:~|null|none|''|"")?\s*(?:#.*)?$/iu.test(head)
  const block = /^[>|][-+\d]*(?:\s+#.*)?$/u.test(head)
  if (rest.some((line) => /^\s*-(?:\s|$)/u.test(line)))
    return empty || block ? [...rest] : [`  - ${head}`, ...rest]
  if (empty) return [...rest]
  const text = (block ? rest : [head, ...rest])
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' ')
  if (text === '') return []
  return [`  - ${block ? `'${text.replaceAll("'", "''")}'` : text}`]
}
