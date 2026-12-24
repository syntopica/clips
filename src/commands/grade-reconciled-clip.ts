import type { Clip } from '../clips/clip.ts'
import type { PageGrader } from '../grade/page-grader.ts'
import { readLedgerSafely } from '../ledger/read-ledger-safely.ts'
import { gradeCreatedPages } from './grade-created-pages.ts'
import type { Repositories } from './repositories.ts'

/** Grading for a clip whose publication an earlier run left half done.
 *
 * Grading follows reconciliation, so a run that stopped before that never
 * graded the pages it had already pushed, and nothing else records that they
 * were not. The ledger holds what the grader needs: the base the pages were
 * new against, their paths, and who wrote them. */
export const gradeReconciledClip = async (
  repositories: Repositories,
  clip: Clip,
  grader: PageGrader | null,
): Promise<void> => {
  if (grader === null) return
  const clipId = clip.metadata.clip_id
  const read = await readLedgerSafely(repositories.brain, clipId)
  if (read.kind !== 'readable') {
    process.stdout.write(
      `${clipId}: not graded, its ledger is ${read.kind}; run clips grade --page on the pages it created\n`,
    )
    return
  }
  const { brainBaseCommit, pagesTouched, synthesizer } = read.ledger
  await gradeCreatedPages(
    repositories,
    {
      baseSha: brainBaseCommit,
      validatedPaths: pagesTouched,
      identity: synthesizer,
    },
    grader,
  )
}
