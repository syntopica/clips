import { citedSourcesNote } from '../review/cited-sources-note.ts'
import type { ReviewOutcome } from '../review/review-outcome.ts'
import { reviewSummary } from '../review/review-summary.ts'
import { readPageText } from '../validation/read-page-text.ts'
import type { ReviewClipDiffInput } from './review-clip-diff-input.ts'
import { worktreeChangedPaths } from './worktree-changed-paths.ts'
import { worktreeDiff } from './worktree-diff.ts'

/** Step 8: put the validated diff in front of the reviewer, with the full
 * diff available on demand, followed by the source each added marker names. */
export const reviewClipDiff = async (
  input: ReviewClipDiffInput,
): Promise<ReviewOutcome> =>
  input.reviewer.review({
    summary: await reviewSummary(input.worktree, input.clip, input.paths),
    authorModel: input.authorModel,
    clipId: input.clip.metadata.clip_id,
    changedPaths: async () => worktreeChangedPaths(input.worktree, input.paths),
    fullDiff: async () => {
      const diff = await worktreeDiff(input.worktree, input.paths)
      const notes = await Promise.all(
        input.paths.map(async (path) => {
          const page = await readPageText(input.worktree, path)
          return page.ok ? citedSourcesNote(diff, path, page.text) : ''
        }),
      )
      const cited = notes.join('')
      return cited === ''
        ? diff
        : `${diff}\nSources the added markers name:\n${cited}`
    },
  })
