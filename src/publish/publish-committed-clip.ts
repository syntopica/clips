import type { Clip } from '../clips/clip.ts'
import type { Repositories } from '../commands/repositories.ts'
import { fastForward } from '../git/fast-forward.ts'
import { fetchOrigin } from '../git/fetch-origin.ts'
import { reconcileClip } from '../reconcile/reconcile-clip.ts'
import { approveCommit } from './approve-commit.ts'
import { clearApprovedPublish } from './clear-approved-publish.ts'
import { publishBranch } from './publish-branch.ts'

/** Steps 10-11: the wiki+ledger commit reaches origin/main before local
 * integration, then the clip is reconciled (SPEC:399-433). The commit is
 * recorded as approved until then, so a run stopped here can be recovered.
 * Returns the sha origin/main carries. */
export const publishCommittedClip = async (
  repositories: Repositories,
  clip: Clip,
  worktree: string,
  commitSha: string,
): Promise<string> => {
  const clipId = clip.metadata.clip_id
  await approveCommit(repositories.brain, clipId, commitSha)
  const published = await publishBranch(
    repositories.brain,
    worktree,
    clipId,
    commitSha,
  )
  await clearApprovedPublish(repositories.brain, clipId)
  await fetchOrigin(repositories.brain)
  await fastForward(repositories.brain, 'origin/main')
  await reconcileClip(repositories.clips, repositories.brain, clip, published)
  return published
}
