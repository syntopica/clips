import type { EvidenceMarkers } from './evidence-markers.ts'
import { gradeRunFailure } from './grade-run-failure.ts'
import type { GradeRunner } from './grade-runner.ts'
import { gradeVerdictFailure } from './grade-verdict-failure.ts'
import type { GradedPage } from './graded-page.ts'
import { parseGradeOutput } from './parse-grade-output.ts'

/** What one grading run said about a page: a verdict, or why there is none.
 *
 * A runner that throws is a page without a verdict too. A refused request to
 * the worker used to end the whole pass, and the report is printed after the
 * last page, so the findings already paid for were never shown. Neither is a
 * message from a run that failed: a killed grader leaves whatever it had. */
export const pageVerdict = async (
  runner: GradeRunner,
  root: string,
  pagePath: string,
  markers: EvidenceMarkers,
): Promise<Pick<GradedPage, 'result' | 'failure' | 'retryable'>> => {
  try {
    const run = await runner.run(root, pagePath, [...markers.keys()], markers)
    const result = run.exitCode === 0 ? parseGradeOutput(run.lastMessage) : null
    if (result === null)
      return { result: null, failure: gradeRunFailure(run), retryable: true }
    const unusable = gradeVerdictFailure(result)
    return unusable === null
      ? { result, failure: null }
      : { result: null, failure: unusable, retryable: true }
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return {
      result: null,
      failure: `grader could not run: ${reason}`,
      retryable: true,
    }
  }
}
