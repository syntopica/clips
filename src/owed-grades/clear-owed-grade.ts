import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { owedGradesDirectory } from './owed-grades-directory.ts'

/** Drop the note once the grader has seen the pages. */
export const clearOwedGrade = async (
  brainRepository: string,
  clipId: string,
): Promise<void> => {
  const directory = await owedGradesDirectory(brainRepository)
  if (directory !== null)
    await rm(join(directory, `${clipId}.json`), { force: true })
}
