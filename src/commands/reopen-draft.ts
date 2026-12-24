import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { GitFailedError } from '../git/git-failed-error.ts'
import { runGit } from '../git/run-git.ts'
import { indexRepositoryPath } from '../layout/index-repository-path.ts'

/** Puts a reviewed worktree back to what the synthesizer left, so a second run
 * is validated like the first: the pages it created are untracked again (the
 * review marked them intent-to-add) and the derived root map is the base
 * commit's, which a synthesis may not touch. A base without a root map has
 * nothing to restore, so the derived one is removed. */
export const reopenDraft = async (worktree: string): Promise<void> => {
  const reset = await runGit(worktree, ['reset', '-q'])
  if (reset.exitCode !== 0)
    throw new GitFailedError(['reset'], reset.exitCode, reset.stderr)
  const index = indexRepositoryPath()
  const restored = await runGit(worktree, ['checkout', 'HEAD', '--', index])
  if (restored.exitCode !== 0) await rm(join(worktree, index), { force: true })
}
