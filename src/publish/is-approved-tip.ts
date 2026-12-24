import { ULID_PATTERN } from '../clips/ulid-pattern.ts'
import { refExists } from '../git/ref-exists.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { approvedPublishRef } from './approved-publish-ref.ts'

/** Whether the publisher recorded this branch tip as the clip's approved
 * commit. `clipId` comes from a branch name, so a suffix such as `-orig`
 * answers no instead of throwing. */
export const isApprovedTip = async (
  repository: string,
  clipId: string,
  tip: string,
): Promise<boolean> => {
  if (!ULID_PATTERN.test(clipId)) return false
  const ref = approvedPublishRef(clipId)
  if (!(await refExists(repository, ref))) return false
  return (await resolveCommit(repository, ref)) === tip
}
