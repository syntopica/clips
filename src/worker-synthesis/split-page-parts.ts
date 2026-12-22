import type { PageParts } from './page-parts.ts'

/** Splits a page into its frontmatter and one segment per heading. Headings
 * are read as `pageHeadings` reads them, outside fenced code only, so what the
 * merge treats as a section is what the validator counts as one. */
export const splitPageParts = (page: string): PageParts => {
  const lines = page.split('\n')
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  let current: string[] = []
  const segments = [{ heading: '', level: 0, lines: current }]
  let fenced = false
  for (const line of lines.slice(end + 1)) {
    if (line.startsWith('```')) fenced = !fenced
    const heading = fenced ? null : /^(#{1,6})\s+(\S.*)$/u.exec(line)
    if (heading !== null) {
      current = []
      segments.push({
        heading: (heading[2] ?? '').trimEnd(),
        level: (heading[1] ?? '').length,
        lines: current,
      })
    }
    current.push(line)
  }
  return {
    frontmatter: end === -1 ? null : lines.slice(1, end),
    segments,
  }
}
