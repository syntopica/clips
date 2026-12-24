import { frontmatterListLines } from '../audit/frontmatter-list-lines.ts'
import { contradictionValues } from '../worker-synthesis/contradiction-values.ts'
import { modifiedPageTexts } from './modified-page-texts.ts'
import type { WorktreeChange } from './worktree-change.ts'

/** Null when this change keeps every `contradictions:` entry the committed page
 * recorded; otherwise which ones it dropped.
 *
 * An entry is a disagreement still open. Closing one is a decision about which
 * source is right, made by the person who edits the page outside a synthesis;
 * a draft written from captured text may add entries, in any order, and
 * nothing else. */
export const contradictionsRetainedFailure = async (
  worktree: string,
  change: WorktreeChange,
): Promise<string | null> => {
  const texts = await modifiedPageTexts(worktree, change)
  if (texts === null) return null
  const [before = [], after = []] = [texts.committed, texts.current].map(
    (page) => contradictionValues(frontmatterListLines(page, 'contradictions')),
  )
  const dropped = before.filter((entry) => !after.includes(entry))
  return dropped.length === 0
    ? null
    : `contradictions: lost ${String(dropped.length)} recorded entry(ies), starting "${dropped[0]?.slice(0, 60) ?? ''}"; a synthesis adds to the list and never removes from it`
}
