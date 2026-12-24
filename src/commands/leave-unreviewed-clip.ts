import type { Clip } from '../clips/clip.ts'
import { indexRepositoryPath } from '../layout/index-repository-path.ts'
import { discardWorktreeChanges } from '../synthesis/discard-worktree-changes.ts'
import { keepUnreviewedDraft } from '../worker-synthesis/keep-unreviewed-draft.ts'
import { unreviewedDraftPath } from '../worker-synthesis/unreviewed-draft-path.ts'
import { WORKER_SYNTHESIS_BOUNDARY } from '../worker-synthesis/worker-synthesis-boundary.ts'
import type { ClipOutcome } from './clip-outcome.ts'
import { reopenDraft } from './reopen-draft.ts'
import type { ReviewedPages } from './reviewed-pages.ts'

/** A draft whose review never finished: the clip stays pending for the next run.
 *
 * The draft leaves the worktree on purpose. Kept there, its branch would stop
 * every later run at this clip until a person cleared it, which is the manual
 * step an unfinished review must not cost. One the worker wrote is kept outside
 * the branch, where the worker's synthesizer picks it up again; any other
 * transport writes the clip anew. */
export const leaveUnreviewedClip = async (
  clip: Clip,
  worktree: string,
  reviewed: ReviewedPages,
  guidance: string,
): Promise<ClipOutcome> => {
  const { verdict, reason, pages } = reviewed
  await reopenDraft(worktree)
  const file =
    pages.identity.boundary === WORKER_SYNTHESIS_BOUNDARY
      ? await unreviewedDraftPath(worktree, clip.directory, guidance)
      : null
  if (file !== null) {
    const written = pages.paths.filter((path) => path !== indexRepositoryPath())
    await keepUnreviewedDraft(file, worktree, written, pages.identity)
  }
  await discardWorktreeChanges(worktree)
  process.stdout.write(
    `${clip.metadata.clip_id}: left pending, its draft was not reviewed: ${reason}\n`,
  )
  return verdict === 'exhausted' ? 'exhausted' : 'stopped'
}
