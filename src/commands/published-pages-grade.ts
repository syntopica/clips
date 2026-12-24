import type { PageGrader } from '../grade/page-grader.ts'
import type { OwedGrade } from '../owed-grades/owed-grade.ts'

/** The grade one clip's publication is followed by. A null grader is `--grade`
 * left off. */
export type PublishedPagesGrade = OwedGrade & {
  clipId: string
  grader: PageGrader | null
}
