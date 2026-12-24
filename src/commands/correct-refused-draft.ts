import { sameAuthorTiers } from '../grade/same-author-tiers.ts'
import { indexRepositoryPath } from '../layout/index-repository-path.ts'
import { formatCorrectionGuidance } from '../rejections/format-correction-guidance.ts'
import { readRejections } from '../rejections/read-rejections.ts'
import { validateSynthesis } from '../validation/validate-synthesis.ts'
import type { ClipOutcomeResult } from './clip-outcome-result.ts'
import { deriveWorktreePages } from './derive-worktree-pages.ts'
import { observeSynthesis } from './observe-synthesis.ts'
import { reopenDraft } from './reopen-draft.ts'
import type { SynthesizeReviewAndPublishClipInput } from './synthesize-review-and-publish-clip-input.ts'
import type { SynthesizedPagesResult } from './synthesized-pages-result.ts'
import { worktreeDiff } from './worktree-diff.ts'

/** Sends a refused draft back to its author once, with the reviewer's reason,
 * and returns the corrected pages ready for a second review, or null when there
 * is no correction to review: the author cannot be placed, somebody else
 * answered, nothing changed, or the result does not validate. A null costs the
 * clip nothing, because the refusal it already has still stands.
 *
 * Only the draft's own author may answer. The second reviewer and the grader
 * are kept away from the one author the run names, so a second writer could end
 * up approving its own words.
 *
 * `pagesRead` stays the first run's: the second one opens the draft itself,
 * which says nothing about what informed the page. */
export const correctRefusedDraft = async (
  input: SynthesizeReviewAndPublishClipInput,
  draft: SynthesizedPagesResult,
  reason: string,
): Promise<SynthesizedPagesResult | ClipOutcomeResult | null> => {
  const { repositories, clip, worktree, baseSha } = input
  const author = draft.identity.model
  if (!sameAuthorTiers(author, author)) return null
  const refused = await worktreeDiff(worktree, draft.paths)
  const pages = draft.paths.filter((path) => path !== indexRepositoryPath())
  await reopenDraft(worktree)
  const { synthesis } = await observeSynthesis({
    repositories,
    clip,
    worktree,
    synthesizer: input.dependencies.synthesizer,
    guidance: formatCorrectionGuidance(
      [
        ...(await readRejections(clip.directory)),
        { at: new Date().toISOString(), reason, automatic: true },
      ],
      pages,
    ),
    correction: { author, pages },
  })
  if (synthesis.needsClaude || synthesis.skipped) return null
  if (!sameAuthorTiers(author, synthesis.identity.model)) return null
  const validation = await validateSynthesis(
    repositories.brain,
    worktree,
    baseSha,
    clip.metadata.url,
  )
  if (!validation.ok) return null
  const derived = await deriveWorktreePages(
    repositories,
    clip,
    worktree,
    validation.paths,
  )
  if ('outcome' in derived) return derived
  const corrected = {
    ...draft,
    paths: derived.paths,
    identity: synthesis.identity,
  }
  return (await worktreeDiff(worktree, corrected.paths)) === refused
    ? null
    : corrected
}
