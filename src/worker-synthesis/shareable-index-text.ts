import { SENSITIVE_PAGE_DIRECTORIES } from '../grade/sensitive-page-directories.ts'

/** The wiki index without the entries of the sensitive page directories.
 *
 * An entry is a page's name and its one-line summary, which for a person or a
 * company is private in itself. Nothing is lost by leaving it out: those pages
 * are never shown to the writing pass, so choosing one could only fail. An
 * entry the formatter wrapped goes with its continuation lines, whatever they
 * open with, and with the entries nested under it. */
export const shareableIndexText = (indexText: string): string => {
  let withheld: number | null = null
  return indexText
    .split('\n')
    .filter((line) => {
      const margin = line.length - line.trimStart().length
      const bullet = /^\s*[-*]\s/u.test(line)
      if (
        /^(?:\s*$|#{1,6}\s)/u.test(line) ||
        (bullet && withheld !== null && margin <= withheld)
      )
        withheld = null
      const named = /^\s*[-*]\s+\[\[(?<page>[^\]|#]+)/u.exec(line)?.groups?.[
        'page'
      ]
      if (
        withheld === null &&
        SENSITIVE_PAGE_DIRECTORIES.some((directory) =>
          named?.trim().startsWith(directory),
        )
      )
        withheld = margin
      return withheld === null
    })
    .join('\n')
}
