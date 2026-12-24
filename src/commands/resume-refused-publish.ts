import type { Clip } from '../clips/clip.ts'
import { commitStagedChanges } from '../git/commit-staged-changes.ts'
import { GitCommitFailedError } from '../git/git-commit-failed-error.ts'
import { instanceCommitMessage } from '../git/instance-commit-message.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import type { PageGrader } from '../grade/page-grader.ts'
import { approvedPublishRef } from '../publish/approved-publish-ref.ts'
import { findRefusedPublish } from '../publish/find-refused-publish.ts'
import { publishCommittedClip } from '../publish/publish-committed-clip.ts'
import { rebaseRefusedPublish } from '../publish/rebase-refused-publish.ts'
import type { ClipOutcome } from './clip-outcome.ts'
import { gradeCreatedPages } from './grade-created-pages.ts'
import { reportKeptArtifacts } from './report-kept-artifacts.ts'
import type { Repositories } from './repositories.ts'

/** Finishes a publication the reviewer approved and a commit hook refused,
 * without a model writing the clip again; null when there is none.
 *
 * The hooks run again on the commit, so a refusal that still stands is
 * reported and stops this clip only. Thrown, as the first refusal is, it would
 * end every later run at the same clip. */
export const resumeRefusedPublish = async (
  repositories: Repositories,
  clip: Clip,
  grader: PageGrader | null,
): Promise<ClipOutcome | null> => {
  const refused = await findRefusedPublish(repositories.brain, clip)
  if (refused === null) return null
  const clipId = clip.metadata.clip_id
  const { worktree, ledger, validatedPaths } = refused
  const stop = (reason: string): ClipOutcome => {
    process.stdout.write(
      `${clipId}: approved draft in ${worktree} not published: ${reason}\n`,
    )
    return 'stopped'
  }
  const conflict = await rebaseRefusedPublish(
    repositories.brain,
    clipId,
    refused,
  )
  if (conflict !== null) return stop(conflict)
  const baseSha = await resolveCommit(worktree, 'HEAD')
  try {
    await commitStagedChanges(
      worktree,
      instanceCommitMessage({ kind: 'publish', clipId }),
    )
  } catch (error) {
    if (error instanceof GitCommitFailedError) return stop(error.message)
    throw error
  }
  try {
    await runGitOrThrow(repositories.brain, [
      'update-ref',
      '-d',
      approvedPublishRef(clipId),
    ])
    const commitSha = await resolveCommit(worktree, 'HEAD')
    await publishCommittedClip(repositories, clip, worktree, commitSha)
    await gradeCreatedPages(
      repositories,
      { baseSha, validatedPaths, identity: ledger.synthesizer },
      grader,
    )
    return 'published'
  } finally {
    await reportKeptArtifacts(repositories.brain, clipId, worktree)
  }
}
