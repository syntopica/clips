import { GitFailedError } from '../git/git-failed-error.ts'
import { runGit } from '../git/run-git.ts'

/** `git diff HEAD` over these paths, in one spelling whatever the user's git
 * settings say. `git diff` leaves out untracked files, so a page the synthesis
 * created is marked intent-to-add first, which changes no content.
 *
 * The spelling matters: the guard that keeps sensitive pages from an automatic
 * reviewer reads these headers, and quoted paths, another prefix, colour or an
 * external diff tool each hid a page from it. A rename is shown as a removal
 * and an addition, so both of its paths have a header of their own. */
export const runWorktreeDiff = async (
  worktree: string,
  options: readonly string[],
  paths: readonly string[],
): Promise<string> => {
  let diff = ''
  for (const command of [
    ['add', '-N'],
    [
      '-c',
      'core.quotePath=false',
      '-c',
      'diff.noprefix=false',
      '-c',
      'diff.mnemonicprefix=false',
      'diff',
      '--src-prefix=a/',
      '--dst-prefix=b/',
      '--no-color',
      '--no-ext-diff',
      '--no-renames',
      ...options,
      'HEAD',
    ],
  ]) {
    const args = [...command, '--', ...paths]
    const result = await runGit(worktree, args)
    if (result.exitCode !== 0)
      throw new GitFailedError(args, result.exitCode, result.stderr)
    diff = result.stdout
  }
  return diff
}
