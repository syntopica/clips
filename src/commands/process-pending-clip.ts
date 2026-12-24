import type { Clip } from '../clips/clip.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { archiveRejectedDraft } from '../publish/archive-rejected-draft.ts'
import { createIngestWorktree } from '../publish/create-ingest-worktree.ts'
import { formatRejectionGuidance } from '../rejections/format-rejection-guidance.ts'
import { readRejections } from '../rejections/read-rejections.ts'
import type { ClipOutcome } from './clip-outcome.ts'
import type { IngestDependencies } from './ingest-dependencies.ts'
import { reportKeptArtifacts } from './report-kept-artifacts.ts'
import { reportKeptIngestBranch } from './report-kept-ingest-branch.ts'
import type { Repositories } from './repositories.ts'
import { resumeRefusedPublish } from './resume-refused-publish.ts'
import { synthesizeReviewAndPublishClip } from './synthesize-review-and-publish-clip.ts'

/** Steps 6-8 of the pipeline for one clip routed synthesis-candidate: create
 * an isolated worktree, then hand it to synthesizeReviewAndPublishClip for
 * synthesis, validation, review and publication. Worktree cleanup is
 * unforced, so abandoned work is kept and reported rather than destroyed.
 *
 * A rejection is kept too. Why the reviewer turned a draft down is recorded on
 * the clip and read back here as `guidance` on the next run, so the model is
 * told what was wrong rather than reproducing the draft that was refused.
 *
 * What a rejection also keeps is the branch and the draft. A clip still pending
 * with a rejection on record is one the pipeline means to write again, so its
 * draft is archived and its branch cleared first; before 2026-12-22 that was a
 * manual step, and no unattended run ever reached the guidance. Any other kept
 * branch stops the clip here: a re-run that walked into `git worktree add -b`
 * stopped the whole batch inside git.
 *
 * Before any of that, an approved draft whose commit a hook refused is
 * published as it is: it needs no model and no second review. */
export const processPendingClip = async (
  repositories: Repositories,
  clip: Clip,
  dependencies: IngestDependencies,
): Promise<ClipOutcome> => {
  const clipId = clip.metadata.clip_id
  const resumed = await resumeRefusedPublish(
    repositories,
    clip,
    dependencies.grader,
  )
  if (resumed !== null) return resumed
  const rejections = await readRejections(clip.directory)
  if (rejections.length > 0)
    await archiveRejectedDraft(repositories.brain, clipId)
  if (await reportKeptIngestBranch(repositories.brain, clipId)) return 'stopped'
  const guidance = formatRejectionGuidance(rejections)
  const baseSha = await resolveCommit(repositories.brain, 'origin/main')
  const clipRepoCommit = await resolveCommit(repositories.clips, 'main')
  const worktree = await createIngestWorktree(
    repositories.brain,
    clipId,
    baseSha,
  )
  try {
    return await synthesizeReviewAndPublishClip({
      repositories,
      clip,
      worktree,
      dependencies,
      baseSha,
      clipRepoCommit,
      guidance,
    })
  } finally {
    await reportKeptArtifacts(repositories.brain, clipId, worktree)
  }
}
