import { mergeIntoTree } from '../git/merge-into-tree.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { indexRepositoryPath } from '../layout/index-repository-path.ts'
import { reviewedChangesFailure } from '../validation/reviewed-changes-failure.ts'
import { ingestDraftRef } from './ingest-draft-ref.ts'
import { recordApprovedPublish } from './record-approved-publish.ts'
import type { RefusedPublish } from './refused-publish.ts'
import { restageIndexMap } from './restage-index-map.ts'
import { restageTree } from './restage-tree.ts'

/** Moves an approved publication onto the current origin/main, still staged.
 * Returns why it could not, or null; on a reason the worktree is as it was.
 *
 * The merge is computed before the worktree changes, so a page conflict costs
 * nothing. A conflict in the index alone is not one: that file is derived, and
 * it is where neighbouring lines from two clips meet, so it is generated again
 * from the merged pages. The approval may be days old, so a page a person has
 * marked reviewed since is refused here as validation would refuse it.
 *
 * The draft ref holds the original while the worktree is between two states.
 * A run stopped there leaves it, and recovery then keeps the branch for an
 * operator instead of cleaning up a half-moved worktree. */
export const rebaseRefusedPublish = async (
  brainRepository: string,
  clipId: string,
  { worktree, approved }: RefusedPublish,
): Promise<string | null> => {
  const base = await resolveCommit(worktree, 'HEAD')
  const target = await resolveCommit(brainRepository, 'origin/main')
  if (base === target) return null
  const merged = await mergeIntoTree(worktree, base, target, approved)
  const index = indexRepositoryPath()
  const pages = merged.conflicts.filter((path) => path !== index)
  if (pages.length > 0)
    return `it conflicts with origin/main in ${pages.join(', ')}`

  const ref = ingestDraftRef(clipId)
  await runGitOrThrow(worktree, ['update-ref', ref, approved])
  await restageTree(worktree, target, merged.tree)
  const failure =
    (await reviewedChangesFailure(worktree)) ??
    (merged.conflicts.length === 0
      ? null
      : await restageIndexMap(brainRepository, worktree))
  if (failure === null) await recordApprovedPublish(worktree, clipId)
  else await restageTree(worktree, base, approved)
  await runGitOrThrow(worktree, ['update-ref', '-d', ref, approved])
  return failure
}
