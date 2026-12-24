import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { OwedGrade } from './owed-grade.ts'
import { owedGradesDirectory } from './owed-grades-directory.ts'

/** Note that a clip's pages are to be graded, before they are published. */
export const recordOwedGrade = async (
  brainRepository: string,
  clipId: string,
  owed: OwedGrade,
): Promise<void> => {
  const directory = await owedGradesDirectory(brainRepository)
  if (directory === null) return
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, `${clipId}.json`), JSON.stringify(owed))
}
