import { clearOwedGrade } from '../owed-grades/clear-owed-grade.ts'
import { recordOwedGrade } from '../owed-grades/record-owed-grade.ts'
import { gradeCreatedPages } from './grade-created-pages.ts'
import type { PublishedPagesGrade } from './published-pages-grade.ts'
import type { Repositories } from './repositories.ts'

/** Run the step that makes a clip count as processed, then grade its pages.
 *
 * The grade is noted as owed first, because after that step no later run would
 * look at the clip again: one that stopped in between left pages nobody read,
 * and said nothing. */
export const publishThenGrade = async (
  repositories: Repositories,
  { clipId, grader, ...owed }: PublishedPagesGrade,
  publish: () => Promise<unknown>,
): Promise<void> => {
  if (grader !== null) await recordOwedGrade(repositories.brain, clipId, owed)
  await publish()
  if (grader === null) return
  if (await gradeCreatedPages(repositories, owed, grader))
    await clearOwedGrade(repositories.brain, clipId)
  else
    process.stderr.write(
      `${clipId}: its pages are still ungraded; the next run with --grade retries\n`,
    )
}
