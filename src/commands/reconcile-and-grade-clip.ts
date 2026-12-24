import type { Clip } from '../clips/clip.ts'
import type { PageGrader } from '../grade/page-grader.ts'
import { repositoryPagePath } from '../layout/repository-page-path.ts'
import { readLedgerSafely } from '../ledger/read-ledger-safely.ts'
import { reconcileClip } from '../reconcile/reconcile-clip.ts'
import { publishThenGrade } from './publish-then-grade.ts'
import type { Repositories } from './repositories.ts'

/** Finish a publication an earlier run left half done, and grade its pages.
 *
 * Grading follows reconciliation, so a run that stopped before that never
 * graded the pages it had already pushed. The ledger holds what the grader
 * needs: the base the pages were new against, their page paths, and who wrote
 * them. */
export const reconcileAndGradeClip = async (
  repositories: Repositories,
  clip: Clip,
  commit: string,
  grader: PageGrader | null,
): Promise<void> => {
  const clipId = clip.metadata.clip_id
  const reconcile = async (): Promise<unknown> =>
    reconcileClip(repositories.clips, repositories.brain, clip, commit)
  const read = await readLedgerSafely(repositories.brain, clipId)
  if (read.kind !== 'readable') {
    await reconcile()
    if (grader !== null)
      process.stdout.write(
        `${clipId}: not graded, its ledger is ${read.kind}; run clips grade --page on the pages it created\n`,
      )
    return
  }
  const { brainBaseCommit, pagesTouched, synthesizer } = read.ledger
  await publishThenGrade(
    repositories,
    {
      clipId,
      grader,
      baseSha: brainBaseCommit,
      validatedPaths: pagesTouched.map(repositoryPagePath),
      model: synthesizer.model,
    },
    reconcile,
  )
}
