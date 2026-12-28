import { gradePages } from '../commands/grade-pages.ts'
import type { PageGrader } from '../grade/page-grader.ts'
import { EXIT_CODE } from './exit-code.ts'

/** `--grade` wires the grade pass into the ingest run itself; without it the
 * run is ungraded, which is what every batch before 2026-08-02 was. Off by
 * default because grading doubles the codex quota a clip costs, and a flag was
 * the cheaper of the two shapes the backlog weighed against grading every
 * page. */
export const selectPageGrader = (enabled: boolean): PageGrader | null =>
  enabled
    ? {
        grade: async (...pass) => {
          const { exit, unfinished } = await gradePages(...pass)
          return unfinished ? EXIT_CODE.fatalLocal : exit
        },
      }
    : null
