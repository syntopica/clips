import { repositoryPagePath } from '../layout/repository-page-path.ts'
import { recordedPageAuthors } from '../ledger/recorded-page-authors.ts'
import type { GradeRunner } from './grade-runner.ts'
import { runnerForRecordedAuthors } from './runner-for-recorded-authors.ts'
import { selectGradeRunner } from './select-grade-runner.ts'

/** Which runner grades each page. A run that wrote them all names one author
 * for the batch; without it, each page is kept off the models its own ledgers
 * name. */
export const gradeRunnerForPage = async (
  brainRepository: string,
  name: string | null,
  author: string | null,
): Promise<(page: string) => GradeRunner> => {
  if (author !== null) {
    const runner = selectGradeRunner(name, author)
    return () => runner
  }
  const authors = await recordedPageAuthors(brainRepository)
  return (page) =>
    runnerForRecordedAuthors(name, authors.get(repositoryPagePath(page)) ?? [])
}
