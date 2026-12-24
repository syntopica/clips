import { resolveCommit } from '../git/resolve-commit.ts'
import { clearApprovedPublish } from '../publish/clear-approved-publish.ts'
import { beginReadObservation } from '../reads/begin-read-observation.ts'
import { finishReadObservation } from '../reads/finish-read-observation.ts'
import { routeToNeedsClaude } from '../reconcile/route-to-needs-claude.ts'
import { clipRunOf } from '../runs/clip-run-of.ts'
import { recordClipRun } from '../runs/record-clip-run.ts'
import { validateSynthesis } from '../validation/validate-synthesis.ts'
import type { ClipOutcomeResult } from './clip-outcome-result.ts'
import { deriveWorktreePages } from './derive-worktree-pages.ts'
import type { SynthesizeAndValidateInput } from './synthesize-and-validate-input.ts'
import type { SynthesizedPagesResult } from './synthesized-pages-result.ts'

/** Steps 6-7: run the synthesizer in the worktree, validate what it left there,
 * and derive from it. Returns the path set the reviewer sees and the committer
 * stages, or the clip's outcome when synthesis was skipped, escalated, or
 * anything failed - in which case the clip has already been routed and the
 * brain is untouched.
 *
 * The read observation brackets the synthesizer alone, and it has to: every
 * step below this one reads the whole worktree itself - validation walks each
 * page for its wikilinks, the map generator reads every `summary:` - so a
 * snapshot taken any later would report the CLI's own reads as the model's.
 *
 * The synthesizer reads untrusted text and may have a shell, so an approval it
 * recorded for itself is dropped before anything trusts one. */
export const synthesizeAndValidate = async (
  input: SynthesizeAndValidateInput,
): Promise<SynthesizedPagesResult | ClipOutcomeResult> => {
  const { repositories, clip, worktree, synthesizer, guidance } = input
  const clipId = clip.metadata.clip_id
  const base = await resolveCommit(worktree, 'HEAD')
  const observation = await beginReadObservation(worktree)
  const startedAt = new Date()
  const synthesis = await synthesizer.synthesize({
    clipDirectory: clip.directory,
    worktree,
    guidance,
  })
  const finishedAt = new Date()
  await clearApprovedPublish(repositories.brain, clipId)
  const pagesRead = await finishReadObservation(worktree, observation)
  await recordClipRun(
    repositories.brain,
    clipId,
    clipRunOf(synthesis, startedAt, finishedAt),
  )
  if (synthesis.exhausted === true) return { outcome: 'exhausted' }
  if (synthesis.skipped) return { outcome: 'skipped' }
  if (synthesis.needsClaude) {
    await routeToNeedsClaude(repositories.clips, clip, {
      stage: 'synthesis',
      code: 'MODEL_ESCALATED',
      message: synthesis.reason,
    })
    return { outcome: 'needs-claude' }
  }
  const validation = await validateSynthesis(repositories.brain, worktree, base)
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
