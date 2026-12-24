import type { Clip } from '../clips/clip.ts'
import { discardWorktreeChanges } from '../synthesis/discard-worktree-changes.ts'
import type { SynthesisResult } from '../synthesis/synthesis-result.ts'
import type { ClipOutcome } from './clip-outcome.ts'

/** A clip nobody finished writing: it stays pending, and the log says why.
 *
 * A transport that ran out of quota may have written part of a page first.
 * That part is dropped, because a kept branch would stop the next run at this
 * clip. A skipped clip keeps what is in its worktree: the person at the
 * terminal may have left work there. One whose job did not finish counts as
 * stopped, so that an unattended run which wrote nothing does not end as a
 * success. */
export const leaveUnwrittenClip = async (
  clip: Clip,
  worktree: string,
  synthesis: SynthesisResult,
): Promise<ClipOutcome> => {
  if (synthesis.reason !== '')
    process.stdout.write(
      `${clip.metadata.clip_id}: left pending: ${synthesis.reason}\n`,
    )
  if (synthesis.interrupted === true) return 'stopped'
  if (synthesis.exhausted !== true) return 'skipped'
  await discardWorktreeChanges(worktree)
  return 'exhausted'
}
