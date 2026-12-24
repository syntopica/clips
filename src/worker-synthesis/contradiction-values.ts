import { listEntryTexts } from '../audit/list-entry-texts.ts'

/** What identifies each `contradictions:` entry in a list's raw lines: its
 * text without the quotes YAML may need around it or the escapes inside them,
 * which come and go when a model copies the line. */
export const contradictionValues = (lines: readonly string[]): string[] =>
  listEntryTexts(lines).map((entry) => {
    const single = /^'(.*)'$/u.exec(entry)?.[1]?.replaceAll("''", "'")
    const double = /^"(.*)"$/u.exec(entry)?.[1]?.replaceAll('\\"', '"')
    return (single ?? double ?? entry).replace(/\s+/gu, ' ').trim()
  })
