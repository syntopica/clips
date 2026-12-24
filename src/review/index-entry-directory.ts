import { SENSITIVE_PAGE_DIRECTORIES } from '../grade/sensitive-page-directories.ts'

/** The sensitive directory a diff shows an index entry of, or null. An entry is
 * a list item opening with a link to its page; a link inside prose is not. */
export const indexEntryDirectory = (
  diffLines: readonly string[],
): string | null => {
  const named = diffLines.flatMap(
    (line) => /^[ +-]\s*[-*]\s+\[\[([^\]|#]+)/u.exec(line)?.[1] ?? [],
  )
  return (
    SENSITIVE_PAGE_DIRECTORIES.find((directory) =>
      named.some((page) => page.trim().startsWith(directory)),
    ) ?? null
  )
}
