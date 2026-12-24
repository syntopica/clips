import { GitFailedError } from './git-failed-error.ts'
import { runGit } from './run-git.ts'

/** Takes everything out of the index and leaves the files as they are, so a new
 * page reads as untracked whether or not its writer staged it. */
export const unstageChanges = async (worktree: string): Promise<void> => {
  const reset = await runGit(worktree, ['reset', '-q'])
  if (reset.exitCode !== 0)
    throw new GitFailedError(['reset'], reset.exitCode, reset.stderr)
}
