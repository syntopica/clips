import { flowListItems } from './flow-list-items.ts'

/** The entry lines of one frontmatter list, given the key's own line and those
 * under it. A list written `[a, b]` comes back one entry a line, because every
 * reader here looks for dashes: read as it stands it has no entries, and a page
 * that committed its sources that way lost them all. */
export const blockListLines = (
  key: string,
  rest: readonly string[],
): string[] => {
  const written = [key.replace(/^[^:]*:/u, ''), ...rest].join(' ').trim()
  return written.startsWith('[')
    ? flowListItems(written).map((item) => `  - ${item}`)
    : [...rest]
}
