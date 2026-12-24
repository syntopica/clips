import { stripControlCharacters } from '../clips/strip-control-characters.ts'
import type { ReviewOutcome } from '../review/review-outcome.ts'
import type { ClipOutcomeResult } from './clip-outcome-result.ts'
import { correctRefusedDraft } from './correct-refused-draft.ts'
import { reviewClipDiff } from './review-clip-diff.ts'
import type { ReviewedPages } from './reviewed-pages.ts'
import type { SynthesizeReviewAndPublishClipInput } from './synthesize-review-and-publish-clip-input.ts'
import type { SynthesizedPagesResult } from './synthesized-pages-result.ts'

/** Step 8, with one second chance: a draft the automatic reviewer refuses is
 * corrected by its author and reviewed again, and only an approval of the
 * correction replaces the refusal. A person at the gate is not second-guessed.
 *
 * One rejection is recorded per run whatever happens here, so the limit still
 * counts runs. It carries both reasons when both drafts were refused; a second
 * review that escalated instead says nothing a writer could act on. */
export const reviewWithCorrection = async (
  input: SynthesizeReviewAndPublishClipInput,
  draft: SynthesizedPagesResult,
): Promise<ReviewedPages | ClipOutcomeResult> => {
  const { clip, worktree, dependencies } = input
  const { reviewer } = dependencies
  const review = async (
    pages: SynthesizedPagesResult,
  ): Promise<ReviewOutcome> =>
    reviewClipDiff({
      worktree,
      clip,
      paths: pages.paths,
      reviewer,
      authorModel: pages.identity.model,
    })
  const first = await review(draft)
  const refused = { ...first, pages: draft }
  if (first.verdict !== 'skip' || !reviewer.automatic) return refused
  const clipId = clip.metadata.clip_id
  const said = stripControlCharacters(first.reason.replaceAll(/\s+/gu, ' '))
  process.stdout.write(
    `${clipId}: draft refused, correcting it once: ${said}\n`,
  )
  const corrected = await correctRefusedDraft(input, draft, first.reason)
  if (corrected === null) {
    process.stdout.write(`${clipId}: no usable correction\n`)
    return refused
  }
  if ('outcome' in corrected) return corrected
  const second = await review(corrected)
  if (second.verdict === 'apply') return { ...second, pages: corrected }
  if (second.verdict !== 'skip') return refused
  return {
    ...refused,
    reason: `${first.reason} After a correction of that draft: ${second.reason}`,
  }
}
