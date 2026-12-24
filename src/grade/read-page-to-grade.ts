import { readFile } from 'node:fs/promises'
import { fileInsidePageRoot } from './file-inside-page-root.ts'
import type { PageToGrade } from './page-to-grade.ts'

/** A page's own file and text, or null when there is no such page. */
export const readPageToGrade = async (
  brainRepository: string,
  page: string,
): Promise<PageToGrade | null> => {
  const absolute = fileInsidePageRoot(brainRepository, page)
  if (absolute === null) return null
  const text = await readFile(absolute, 'utf8').catch(() => null)
  return text === null ? null : { absolute, text }
}
