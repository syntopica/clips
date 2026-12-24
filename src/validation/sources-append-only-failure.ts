import { pageSources } from '../audit/page-sources.ts'
import { appendOnlySources } from '../citations/append-only-sources.ts'
import { pageClaimRefs } from '../citations/page-claim-refs.ts'
import { modifiedPageTexts } from './modified-page-texts.ts'
import type { WorktreeChange } from './worktree-change.ts'

/** Null when this change may reorder nothing; otherwise why not.
 *
 * Judged on the committed page for the reason `reviewedPageFailure` gives: the
 * worktree copy is what the synthesizer just wrote, so comparing it against
 * itself would let one change move a source and rewrite the marker pointing at
 * it in the same breath, which is precisely the silent reattribution the rule
 * exists to stop.
 *
 * Only a modification is judged - a created page has no committed list to
 * preserve. A page without markers may be reordered, because no position is
 * pointed at, but it may not lose an entry: that entry is the only record of
 * where the page's older claims came from. */
export const sourcesAppendOnlyFailure = async (
  worktree: string,
  change: WorktreeChange,
): Promise<string | null> => {
  const texts = await modifiedPageTexts(worktree, change)
  if (texts === null) return null
  const before = pageSources(texts.committed)
  const after = pageSources(texts.current)
  if (pageClaimRefs(texts.current).length === 0) {
    const dropped = before.filter((source) => !after.includes(source))
    return dropped.length === 0
      ? null
      : `sources: lost ${dropped.slice(0, 3).join(', ')}; an entry records where older claims came from, so it is never removed`
  }
  return appendOnlySources(before, after)
    ? null
    : 'sources: was reordered or shortened; on a page carrying claim markers it is append-only, because every marker points at a position'
}
