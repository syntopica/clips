import { pushCommitToMain } from '../git/push-commit-to-main.ts'
import { requireMainBranch } from '../git/require-main-branch.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { rewindRejectedCommit } from './rewind-rejected-commit.ts'

/** Push the repository's main, and when the remote advanced move main onto it
 * without the local commit and let the caller re-apply its deterministic
 * operation - at most twice (SPEC:429-433). Dropping that commit is safe only
 * because the operation can be repeated; `rewindRejectedCommit` holds the
 * cases where it is kept and the run stops instead.
 * Returns true when origin/main has the commit; false means the caller should
 * re-apply and call again. */
export const pushClipsRepository = async (
  clipsRepository: string,
): Promise<boolean> => {
  await requireMainBranch(clipsRepository)
  const commit = await resolveCommit(clipsRepository, 'refs/heads/main')
  const rejection = await pushCommitToMain(clipsRepository, commit)
  if (rejection === null) return true
  await rewindRejectedCommit(clipsRepository, commit, rejection)
  return false
}
