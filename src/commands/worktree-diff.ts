import { runWorktreeDiff } from './run-worktree-diff.ts'

/** The worktree's change to these paths against its base commit. */
export const worktreeDiff = async (
  worktree: string,
  paths: readonly string[],
): Promise<string> => runWorktreeDiff(worktree, [], paths)
