import { listEntryTexts } from '../audit/list-entry-texts.ts'

/** What identifies each `contradictions:` entry in a list's raw lines: its
 * text without the quotes YAML may need around it, which come and go when a
 * model copies the line. */
export const contradictionValues = (lines: readonly string[]): string[] =>
  listEntryTexts(lines).map((entry) =>
    entry.replace(/^(["'])(.*)\1$/, '$2').trim(),
  )
