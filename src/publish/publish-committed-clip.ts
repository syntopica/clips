import type { Clip } from '../clips/clip.ts'
import type { Repositories } from '../commands/repositories.ts'
import { fastForward } from '../git/fast-forward.ts'
import { fetchOrigin } from '../git/fetch-origin.ts'
import { reconcileClip } from '../reconcile/reconcile-clip.ts'
import { publishBranch } from './publish-branch.ts'

/** Steps 10-11: the wiki+ledger commit reaches origin/main before local
 * integration, then the clip is reconciled (SPEC:399-433). Returns the sha
 * origin/main carries. */
export const publishCommittedClip = async (
  repositories: Repositories,
  clip: Clip,
  worktree: string,
  commitSha: string,
): Promise<string> => {
  const published = await publishBranch(
    repositories.brain,
    worktree,
    clip.metadata.clip_id,
    commitSha,
  )
  await fetchOrigin(repositories.brain)
  await fastForward(repositories.brain, 'origin/main')
  await reconcileClip(repositories.clips, repositories.brain, clip, published)
  return published
}
