import { GitFailedError } from '../git/git-failed-error.ts'
import { isAncestor } from '../git/is-ancestor.ts'
import { pushCommitToMain } from '../git/push-commit-to-main.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGit } from '../git/run-git.ts'
import { approveCommit } from './approve-commit.ts'
import { ingestBranchName } from './ingest-branch-name.ts'
import { keepOriginalCommit } from './keep-original-commit.ts'

/** SPEC:399-414: push the ingest commit to main and retry exactly once. When
 * origin/main has not moved the retry is the same push; otherwise it rebuilds
 * the branch on the new origin/main first, by cherry-picking the
 * wiki+ledger commit in the ingest worktree. The changed sha is harmless
 * because the ledger never stores its own commit. A clean cherry-pick carries
 * exactly the validated diff; a conflicting one is aborted, the original
 * commit is preserved on ingest/<clip_id>-orig, and the run stops. Returns
 * the sha origin/main now carries. */
export const publishBranch = async (
  brainRepository: string,
  worktree: string,
  clipId: string,
  commitSha: string,
): Promise<string> => {
  const branch = ingestBranchName(clipId)
  // The commit, not the branch: a synthesizer can detach HEAD and leave its own
  // commit on the branch.
  const rejection = await pushCommitToMain(brainRepository, commitSha)
  if (rejection === null) return commitSha

  if (await isAncestor(brainRepository, 'origin/main', commitSha)) {
    const again = await pushCommitToMain(brainRepository, commitSha)
    if (again === null) return commitSha
    throw new Error(
      `push of ${branch} failed twice although origin/main did not move; ${branch} is kept. ${again}`,
    )
  }
  const original = await keepOriginalCommit(brainRepository, clipId, commitSha)
  const reset = await runGit(worktree, ['reset', '--hard', 'origin/main'])
  if (reset.exitCode !== 0)
    throw new GitFailedError(['reset'], reset.exitCode, reset.stderr)
  const pick = await runGit(worktree, ['cherry-pick', commitSha])
  if (pick.exitCode !== 0) {
    await runGit(worktree, ['cherry-pick', '--abort'])
    throw new Error(
      `push of ${branch} was rejected and the cherry-pick onto the new origin/main conflicts; ` +
        `the original commit is kept on ${original}`,
    )
  }
  const picked = await resolveCommit(worktree, 'HEAD')
  await approveCommit(brainRepository, clipId, picked)
  const second = await pushCommitToMain(brainRepository, picked)
  if (second !== null) {
    throw new Error(
      `push of ${branch} was rejected twice; both ${branch} and ${original} are kept. ${second}`,
    )
  }
  await runGit(brainRepository, ['branch', '-D', original])
  return picked
}
