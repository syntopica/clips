import type { SynthesisResult } from '../synthesis/synthesis-result.ts'
import type { Synthesizer } from '../synthesis/synthesizer.ts'
import { takeUnreviewedDraft } from './take-unreviewed-draft.ts'
import { unreviewedDraftPath } from './unreviewed-draft-path.ts'
import { writeDraftPages } from './write-draft-pages.ts'

/** The writer, except for a clip whose last draft never got its review: that
 * draft is put back instead of being written and paid for again.
 *
 * The coordinator drops an answer once it is collected, so the same clip asked
 * again uses up another of the four keys its prompt has, and the review job
 * already queued for the old draft is never collected. */
export const reuseUnreviewedDraft = (writer: Synthesizer): Synthesizer => ({
  synthesize: async (input): Promise<SynthesisResult> => {
    const { worktree, clipDirectory, guidance, correction } = input
    const file =
      correction === undefined
        ? await unreviewedDraftPath(worktree, clipDirectory, guidance)
        : null
    const draft =
      file === null ? null : await takeUnreviewedDraft(file, worktree)
    if (draft === null) return writer.synthesize(input)
    return {
      pagesTouched: await writeDraftPages(worktree, draft.pages),
      needsClaude: false,
      skipped: false,
      reason: 'an earlier run wrote this draft and its review did not finish',
      identity: draft.identity,
      workerJobIds: [],
    }
  },
})
