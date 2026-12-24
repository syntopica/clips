import { resolveCommit } from '../git/resolve-commit.ts'
import { routeToNeedsClaude } from '../reconcile/route-to-needs-claude.ts'
import { validateSynthesis } from '../validation/validate-synthesis.ts'
import type { ClipOutcomeResult } from './clip-outcome-result.ts'
import { deriveWorktreePages } from './derive-worktree-pages.ts'
import { leaveUnwrittenClip } from './leave-unwritten-clip.ts'
import { observeSynthesis } from './observe-synthesis.ts'
import type { SynthesizeAndValidateInput } from './synthesize-and-validate-input.ts'
import type { SynthesizedPagesResult } from './synthesized-pages-result.ts'

/** Steps 6-7: run the synthesizer in the worktree, validate what it left there,
 * and derive from it. Returns the path set the reviewer sees and the committer
 * stages, or the clip's outcome when synthesis was skipped, escalated, or
 * anything failed - in which case the clip has already been routed and the
 * brain is untouched. */
export const synthesizeAndValidate = async (
  input: SynthesizeAndValidateInput,
): Promise<SynthesizedPagesResult | ClipOutcomeResult> => {
  const { repositories, clip, worktree } = input
  const base = await resolveCommit(worktree, 'HEAD')
  const { synthesis, pagesRead } = await observeSynthesis(input)
  if (synthesis.exhausted === true || synthesis.skipped)
    return { outcome: await leaveUnwrittenClip(clip, worktree, synthesis) }
  if (synthesis.needsClaude) {
    await routeToNeedsClaude(repositories.clips, clip, {
      stage: 'synthesis',
      code: 'MODEL_ESCALATED',
      message: synthesis.reason,
    })
    return { outcome: 'needs-claude' }
  }
  const validation = await validateSynthesis(
    repositories.brain,
    worktree,
    base,
    clip.metadata.url,
  )
  if (!validation.ok) {
    await routeToNeedsClaude(repositories.clips, clip, {
      stage: 'validation',
      code: validation.failure.code,
      message: validation.failure.reason,
    })
    return { outcome: 'needs-claude' }
  }
  const derived = await deriveWorktreePages(
    repositories,
    clip,
    worktree,
    validation.paths,
  )
  if ('outcome' in derived) return derived
  return { paths: derived.paths, pagesRead, identity: synthesis.identity }
}
