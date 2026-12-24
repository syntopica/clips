import { runGit } from '../git/run-git.ts'

/** The blob a path has in the worktree's base commit, or null when that commit
 * does not hold it. */
export const baseBlobId = async (
  worktree: string,
  path: string,
): Promise<string | null> => {
  const args = ['rev-parse', '--verify', '--quiet', `HEAD:${path}`]
  const found = await runGit(worktree, args)
  return found.exitCode === 0 ? found.stdout.trim() : null
}
