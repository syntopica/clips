import { linesOutsideCodeFences } from '../audit/lines-outside-code-fences.ts'

/** A page with `edit` applied to every line, except inside fenced blocks and
 * code spans: a page about this format quotes a marker there and cites
 * nothing with it. */
export const outsideCode = (
  page: string,
  edit: (text: string) => string,
): string => {
  const open = new Map(linesOutsideCodeFences(page))
  return page
    .split('\n')
    .map((line, index) =>
      open.has(index + 1)
        ? line
            .split(/(`[^`]*`)/u)
            .map((part, at) => (at % 2 === 0 ? edit(part) : part))
            .join('')
        : line,
    )
    .join('\n')
}
