import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { approvedPublishRef } from './approved-publish-ref.ts'

/** Records what is staged as the publication the reviewer approved. Only the
 * publisher may call it: the staged index is not evidence by itself, because a
 * synthesizer with a shell can stage files, a ledger included, in the same
 * worktree. */
export const recordApprovedPublish = async (
  worktree: string,
  clipId: string,
): Promise<void> => {
  const tree = await runGitOrThrow(worktree, ['write-tree'])
  const message = `approved publication kept for ${clipId}`
  const commit = await runGitOrThrow(worktree, [
    ...['commit-tree', tree, '-p', 'HEAD'],
    ...['-m', message],
  ])
  await runGitOrThrow(worktree, [
    'update-ref',
    approvedPublishRef(clipId),
    commit,
  ])
}
