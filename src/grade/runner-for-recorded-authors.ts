import { AuthorVerifiesItselfError } from './author-verifies-itself-error.ts'
import type { GradeRunner } from './grade-runner.ts'
import { selectGradeRunner } from './select-grade-runner.ts'

/** The runner for a page handed over without its run, kept off every model the
 * ledger names for it. Where the configured one is such a model, the runner
 * returned refuses that page alone and the rest of the list is still graded. */
export const runnerForRecordedAuthors = (
  name: string | null,
  authors: readonly string[],
): GradeRunner => {
  if (authors.length === 0) return selectGradeRunner(name, null)
  try {
    return selectGradeRunner(name, authors)
  } catch (error) {
    if (!(error instanceof AuthorVerifiesItselfError)) throw error
    return {
      evidenceCeilingBytes: Number.POSITIVE_INFINITY,
      run: async () => Promise.reject(error),
    }
  }
}
