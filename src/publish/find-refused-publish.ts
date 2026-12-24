import type { Clip } from '../clips/clip.ts'
import { contentSha256 } from '../clips/content-sha256.ts'
import { hasUnstagedChanges } from '../git/has-unstaged-changes.ts'
import { refExists } from '../git/ref-exists.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { ledgerRelativePath } from '../ledger/ledger-relative-path.ts'
import { readLedgerSafely } from '../ledger/read-ledger-safely.ts'
import { approvedPublishRef } from './approved-publish-ref.ts'
import { holdsApprovedPublish } from './holds-approved-publish.ts'
import { ingestBranchName } from './ingest-branch-name.ts'
import { ingestDraftRef } from './ingest-draft-ref.ts'
import type { RefusedPublish } from './refused-publish.ts'
import { stagedPaths } from './staged-paths.ts'
import { worktreeForBranch } from './worktree-for-branch.ts'

/** The approved publication an earlier run could not commit, or null.
 *
 * The approval is the ref recordApprovedPublish wrote, and the kept worktree
 * counts only while its index is exactly that commit. Also ruled out: work left
 * outside the index, a clip whose bytes changed since, and a draft ref, which
 * rebaseRefusedPublish leaves behind only when it was interrupted. */
export const findRefusedPublish = async (
  brainRepository: string,
  clip: Clip,
): Promise<RefusedPublish | null> => {
  const clipId = clip.metadata.clip_id
  const ref = approvedPublishRef(clipId)
  if (!(await refExists(brainRepository, ref))) return null
  if (await refExists(brainRepository, ingestDraftRef(clipId))) return null
  const branch = ingestBranchName(clipId)
  const worktree = await worktreeForBranch(brainRepository, branch)
  if (worktree === null) return null
  const approved = await resolveCommit(brainRepository, ref)
  if (!(await holdsApprovedPublish(worktree, approved))) return null
  if (await hasUnstagedChanges(worktree)) return null
  const read = await readLedgerSafely(worktree, clipId)
  if (read.kind !== 'readable') return null
  const { ledger } = read
  if (ledger.contentSha256 !== (await contentSha256(clip.directory)))
    return null
  const validatedPaths = (await stagedPaths(worktree)).filter(
    (path) => path !== ledgerRelativePath(clipId),
  )
  return { worktree, approved, ledger, validatedPaths }
}
