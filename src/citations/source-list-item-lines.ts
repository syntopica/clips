/** The line indexes where the items of a page's `## Sources` list open. The
 * section ends at the next `## ` heading, as `pageClaimsText` reads it. */
export const sourceListItemLines = (lines: readonly string[]): number[] => {
  const heading = lines.findIndex((line) => /^## Sources\s*$/u.test(line))
  if (heading === -1) return []
  const next = lines.findIndex(
    (line, index) => index > heading && line.startsWith('## '),
  )
  const end = next === -1 ? lines.length : next
  return lines.flatMap((line, index) =>
    index > heading && index < end && /^[-*] /u.test(line) ? [index] : [],
  )
}
