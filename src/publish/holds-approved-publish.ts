import { runGitOrThrow } from '../git/run-git-or-throw.ts'

/** Whether a worktree's index is the approved commit's tree, on its base. */
export const holdsApprovedPublish = async (
  worktree: string,
  approved: string,
): Promise<boolean> => {
  const [tree, base] = (
    await runGitOrThrow(worktree, ['show', '-s', '--format=%T %P', approved])
  ).split(' ')
  return (
    (await runGitOrThrow(worktree, ['write-tree'])) === tree &&
    (await runGitOrThrow(worktree, ['rev-parse', 'HEAD'])) === base
  )
}
