import { isAncestor } from '../git/is-ancestor.ts'
import { refExists } from '../git/ref-exists.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { deleteBranch } from './delete-branch.ts'
import { ingestBranchName } from './ingest-branch-name.ts'
import { ingestDraftRef } from './ingest-draft-ref.ts'
import { worktreeForBranch } from './worktree-for-branch.ts'

/** Moves a rejected clip's draft to `refs/archived-ingest-drafts/` and deletes
 * its branch, so the clip can be synthesized again. Call it only for a clip
 * with a recorded rejection. Nothing is lost: the draft commit keeps a ref.
 *
 * It does nothing unless the branch holds no work of its own: a draft ref must
 * exist, no worktree may have the branch checked out, and the branch must
 * already be in origin/main. Anything else is left for an operator. */
export const archiveRejectedDraft = async (
  repository: string,
  clipId: string,
): Promise<void> => {
  const branch = ingestBranchName(clipId)
  const draftRef = ingestDraftRef(clipId)
  if (!(await refExists(repository, `refs/heads/${branch}`))) return
  if (!(await refExists(repository, draftRef))) return
  if ((await worktreeForBranch(repository, branch)) !== null) return
  if (!(await isAncestor(repository, branch, 'origin/main'))) return
  const draft = await resolveCommit(repository, draftRef)
  const archive = `refs/archived-ingest-drafts/${clipId}-${draft.slice(0, 12)}`
  await runGitOrThrow(repository, ['update-ref', archive, draft])
  if ((await deleteBranch(repository, branch)) !== null) return
  await runGitOrThrow(repository, ['update-ref', '-d', draftRef, draft])
  process.stdout.write(`${clipId}: rejected draft archived at ${archive}\n`)
}
