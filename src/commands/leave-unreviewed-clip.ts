import type { Clip } from '../clips/clip.ts'
import { discardWorktreeChanges } from '../synthesis/discard-worktree-changes.ts'
import type { ClipOutcome } from './clip-outcome.ts'
import { reopenDraft } from './reopen-draft.ts'

/** A draft whose review never finished: the clip stays pending and the next run
 * writes it again.
 *
 * The draft is dropped on purpose. Kept, its branch would stop every later run
 * at this clip until a person cleared it, which is the manual step an
 * unfinished review must not cost. */
export const leaveUnreviewedClip = async (
  clip: Clip,
  worktree: string,
  verdict: 'pending' | 'exhausted',
  reason: string,
): Promise<ClipOutcome> => {
  await reopenDraft(worktree)
  await discardWorktreeChanges(worktree)
  process.stdout.write(
    `${clip.metadata.clip_id}: left pending, its draft was not reviewed: ${reason}\n`,
  )
  return verdict === 'exhausted' ? 'exhausted' : 'skipped'
}
