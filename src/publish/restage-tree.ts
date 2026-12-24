import { runGitOrThrow } from '../git/run-git-or-throw.ts'

/** Puts a worktree's branch on `base` with `tree` staged and checked out. */
export const restageTree = async (
  worktree: string,
  base: string,
  tree: string,
): Promise<void> => {
  await runGitOrThrow(worktree, ['reset', '-q', '--hard', base])
  await runGitOrThrow(worktree, ['read-tree', '--reset', '-u', tree])
}
