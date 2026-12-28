import type { PageGrader } from '../grade/page-grader.ts'
import { clearOwedGrade } from '../owed-grades/clear-owed-grade.ts'
import { readOwedGrades } from '../owed-grades/read-owed-grades.ts'
import { gradeCreatedPages } from './grade-created-pages.ts'
import type { Repositories } from './repositories.ts'

/** Grade what an earlier run published and stopped before grading.
 *
 * Its clip is already processed, so nothing in the run would look at the pages
 * again. A grade that fails here is reported and stays owed: the clips waiting
 * in the queue do not depend on it. */
export const gradeOwedPages = async (
  repositories: Repositories,
  grader: PageGrader | null,
): Promise<void> => {
  if (grader === null) return
  for (const [clipId, owed] of await readOwedGrades(repositories.brain)) {
    process.stdout.write(`${clipId}: grading what an earlier run left\n`)
    try {
      if (await gradeCreatedPages(repositories, owed, grader))
        await clearOwedGrade(repositories.brain, clipId)
      else process.stderr.write(`${clipId}: its pages are still ungraded\n`)
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      process.stderr.write(
        `${clipId}: its pages are still ungraded: ${reason}\n`,
      )
    }
  }
}
