import { refExists } from '../git/ref-exists.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { originalBranchName } from './original-branch-name.ts'

/** Puts a clip's backup branch on this commit and returns the branch. One left
 * by an earlier run may hold the only copy of a conflicting commit, so what it
 * pointed at is archived first. */
export const keepOriginalCommit = async (
  repository: string,
  clipId: string,
  commit: string,
): Promise<string> => {
  const branch = originalBranchName(clipId)
  if (await refExists(repository, `refs/heads/${branch}`)) {
    const leftover = await resolveCommit(repository, `refs/heads/${branch}`)
    if (leftover !== commit)
      await runGitOrThrow(repository, [
        'update-ref',
        `refs/archived-ingest-drafts/${clipId}-${leftover.slice(0, 12)}`,
        leftover,
      ])
  }
  await runGitOrThrow(repository, ['branch', '-f', branch, commit])
  return branch
}
