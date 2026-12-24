import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { approvedPublishRef } from './approved-publish-ref.ts'

/** Forgets a clip's approved publication; a clip without one is no error. */
export const clearApprovedPublish = async (
  repository: string,
  clipId: string,
): Promise<void> => {
  await runGitOrThrow(repository, [
    'update-ref',
    '-d',
    approvedPublishRef(clipId),
  ])
}
