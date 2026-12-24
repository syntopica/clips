import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { OwedGradeSchema } from './owed-grade-schema.ts'
import type { OwedGrade } from './owed-grade.ts'
import { owedGradesDirectory } from './owed-grades-directory.ts'

/** Every grade still owed, by clip id. A note cut short by the stop it was
 * written for says nothing and is left out. */
export const readOwedGrades = async (
  brainRepository: string,
): Promise<ReadonlyMap<string, OwedGrade>> => {
  const owed = new Map<string, OwedGrade>()
  const directory = await owedGradesDirectory(brainRepository)
  if (directory === null) return owed
  const names = await readdir(directory).catch((): string[] => [])
  for (const name of names.toSorted()) {
    try {
      const text = await readFile(join(directory, name), 'utf8')
      owed.set(
        name.replace(/\.json$/u, ''),
        OwedGradeSchema.parse(JSON.parse(text)),
      )
    } catch {
      continue
    }
  }
  return owed
}
