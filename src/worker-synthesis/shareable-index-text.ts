import { SENSITIVE_PAGE_DIRECTORIES } from '../grade/sensitive-page-directories.ts'

/** The wiki index without the entries of the sensitive page directories.
 *
 * An entry is a page's name and its one-line summary, which for a person or a
 * company is private in itself. Nothing is lost by leaving it out: those pages
 * are never shown to the writing pass, so choosing one could only fail. An
 * entry the formatter wrapped goes with its continuation lines. */
export const shareableIndexText = (indexText: string): string => {
  let withheld = false
  return indexText
    .split('\n')
    .filter((line) => {
      const named = /^\s*[-*]\s+\[\[(?<page>[^\]|#]+)/u.exec(line)?.groups?.[
        'page'
      ]
      if (named !== undefined)
        withheld = SENSITIVE_PAGE_DIRECTORIES.some((directory) =>
          named.trim().startsWith(directory),
        )
      else if (/^\s*(?:$|#|[-*]\s)/u.test(line)) withheld = false
      return !withheld
    })
    .join('\n')
}
