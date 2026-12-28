import { EXIT_CODE } from '../cli/exit-code.ts'
import { createdPages } from '../grade/created-pages.ts'
import type { PageGrader } from '../grade/page-grader.ts'
import { wikiPagePath } from '../layout/wiki-page-path.ts'
import type { OwedGrade } from '../owed-grades/owed-grade.ts'
import type { Repositories } from './repositories.ts'

/** Step 0 of the post-ingest loop, moved inside the run it grades. It ran by
 * hand until now, which meant a batch that forgot it was silently ungraded -
 * and an ungraded batch leaves the synthesizer as both generator and verifier.
 *
 * A null grader is `--grade` left off, not a failure. The flag is off by
 * default because the pass costs a codex run per page, and it grades only the
 * pages this clip created for the same reason.
 *
 * `model` is who wrote the pages: the grader needs it so it refuses only the
 * models that could have.
 *
 * The validated paths are repository paths and the grader takes page paths, so
 * they are converted here: the sensitive-directory refusal is matched on the
 * page path, and a repository path under a subdirectory would slip past it.
 *
 * False when a page still awaits its grade. */
export const gradeCreatedPages = async (
  repositories: Repositories,
  owed: OwedGrade,
  grader: PageGrader | null,
): Promise<boolean> => {
  if (grader === null) return true
  const created = (
    await createdPages(repositories.brain, owed.baseSha, owed.validatedPaths)
  ).flatMap((path) => {
    const page = wikiPagePath(path)
    return page === null ? [] : [page]
  })
  if (created.length === 0) {
    process.stdout.write('grade: this clip created no new page; not graded\n')
    return true
  }
  const exit = await grader.grade(
    repositories.brain,
    repositories.clips,
    created,
    owed.model,
  )
  return exit !== EXIT_CODE.fatalLocal
}
