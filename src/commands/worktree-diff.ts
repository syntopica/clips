import { GitFailedError } from '../git/git-failed-error.ts'
import { runGit } from '../git/run-git.ts'

/** The worktree's change to these paths against its base commit. `git diff`
 * leaves out untracked files, so a page the synthesis created is marked
 * intent-to-add first, which changes no content. */
export const worktreeDiff = async (
  worktree: string,
  paths: readonly string[],
): Promise<string> => {
  let diff = ''
  for (const command of [
    ['add', '-N'],
    ['diff', 'HEAD'],
  ]) {
    const args = [...command, '--', ...paths]
    const result = await runGit(worktree, args)
    if (result.exitCode !== 0)
      throw new GitFailedError(args, result.exitCode, result.stderr)
    diff = result.stdout
  }
  return diff
}
