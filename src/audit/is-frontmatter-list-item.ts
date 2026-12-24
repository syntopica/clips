/** Whether a frontmatter line that is not indented still belongs to the list
 * above it: an entry with its dash at the start of the line, a comment, or the
 * bracket closing a list written `[a, b]` over several lines. YAML allows all
 * three. Read as the end of the list, the entries after it vanished and the
 * committed ones were put back in front of them, which is no longer YAML. */
export const isFrontmatterListItem = (line: string): boolean =>
  /^(?:-(?:\s|$)|#|\])/.test(line)
