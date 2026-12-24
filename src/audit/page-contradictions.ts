import { frontmatterListLines } from './frontmatter-list-lines.ts'
import { listEntryTexts } from './list-entry-texts.ts'

/** The entries listed under `contradictions:` in a wiki page's frontmatter.
 *
 * Each entry is a line of prose naming what disagrees with what. The field
 * exists so the disagreement is an object the audit can list, not a sentence
 * buried in a paragraph a month later. */
export const pageContradictions = (page: string): string[] =>
  listEntryTexts(frontmatterListLines(page, 'contradictions'))
