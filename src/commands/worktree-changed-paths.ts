import { runWorktreeDiff } from './run-worktree-diff.ts'

/** Which of these paths the worktree's diff touches. NUL-separated output is
 * the one form git never quotes. */
export const worktreeChangedPaths = async (
  worktree: string,
  paths: readonly string[],
): Promise<string[]> => {
  const listed = await runWorktreeDiff(worktree, ['--name-only', '-z'], paths)
  return listed.split('\0').filter((path) => path !== '')
}
