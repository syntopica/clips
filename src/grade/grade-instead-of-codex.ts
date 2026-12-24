import type { CodexRunResult } from '../codex/codex-run-result.ts'
import type { GradeRunner } from './grade-runner.ts'
import { gradeableEvidence } from './gradeable-evidence.ts'

/** Grade a page on `grader` where codex cannot, saying why on stderr. The
 * evidence is checked again because the page was only admitted against codex's
 * ceiling, and this transport may take less. */
export const gradeInsteadOfCodex = async (
  grader: GradeRunner,
  why: string,
  [root, pagePath, evidencePaths]: Parameters<GradeRunner['run']>,
): Promise<CodexRunResult> => {
  const overCeiling = await gradeableEvidence(
    evidencePaths,
    grader.evidenceCeilingBytes,
  )
  if (overCeiling !== null)
    return {
      exitCode: 1,
      lastMessage: null,
      stderrTail: `${why} and the fallback cannot take this page: ${overCeiling}`,
    }
  process.stderr.write(
    `${why} - grading on a model that did not write this batch. Verdicts in ` +
      'this run may come from two different models; pin one with ' +
      'CLIPS_GRADE_RUNNER.\n',
  )
  return grader.run(root, pagePath, evidencePaths)
}
