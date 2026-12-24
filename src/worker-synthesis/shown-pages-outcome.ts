import { sensitiveDirectoryOf } from '../grade/sensitive-directory-of.ts'
import { currentWikiLayout } from '../layout/current-wiki-layout.ts'
import { readShownPages } from './read-shown-pages.ts'
import { selectedPageCandidates } from './selected-page-candidates.ts'
import type { WorkerSelectionOutcome } from './worker-selection-outcome.ts'

/** The named pages the writing pass may see, or a refusal when the only ones
 * named are in directories that never go to a transport. */
export const shownPagesOutcome = async (
  worktree: string,
  names: readonly string[],
  directories: readonly string[],
): Promise<WorkerSelectionOutcome> => {
  const shown = await readShownPages(worktree, names, directories)
  if (shown.length > 0) return { shown }
  const { pageRoot } = currentWikiLayout()
  const withheld = names.find((name) =>
    selectedPageCandidates(name, pageRoot).some(
      (path) => sensitiveDirectoryOf(path) !== null,
    ),
  )
  if (withheld === undefined) return { shown }
  return {
    refusal: `the clip belongs in ${withheld}, a page that is never sent to a synthesis transport`,
    executor: null,
  }
}
