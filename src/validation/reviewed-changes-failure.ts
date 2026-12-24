import { collectWorktreeChanges } from './collect-worktree-changes.ts'
import { reviewedPageFailure } from './reviewed-page-failure.ts'

/** Why a worktree's changes may not land on the commit it stands on, when one
 * of them edits a page a person has marked reviewed; or null. */
export const reviewedChangesFailure = async (
  worktree: string,
): Promise<string | null> => {
  for (const change of await collectWorktreeChanges(worktree)) {
    const failure = await reviewedPageFailure(worktree, change)
    if (failure !== null) return `${change.path}: ${failure}`
  }
  return null
}
