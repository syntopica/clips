/** Whether a frontmatter line that is not indented still belongs to the list
 * above it. YAML allows the dash of an entry at the start of the line and
 * models write it that way; read as the end of the list, the entries vanished
 * and the committed ones were put back in front of them, which is no longer
 * YAML. */
export const isFrontmatterListItem = (line: string): boolean =>
  /^-(?:\s|$)/.test(line)
