import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { approvedPublishRef } from './approved-publish-ref.ts'

/** Records a commit as the clip's approved publication. Recovery pushes an
 * ingest branch only when its tip is this commit: a synthesizer with a shell
 * can commit to that branch itself. */
export const approveCommit = async (
  repository: string,
  clipId: string,
  commit: string,
): Promise<void> => {
  await runGitOrThrow(repository, [
    'update-ref',
    approvedPublishRef(clipId),
    commit,
  ])
}
