import type { Clip } from '../clips/clip.ts'
import type { Repositories } from '../commands/repositories.ts'
import { GitCommitFailedError } from '../git/git-commit-failed-error.ts'
import { instanceCommitMessage } from '../git/instance-commit-message.ts'
import { wikiPagePath } from '../layout/wiki-page-path.ts'
import { ledgerRelativePath } from '../ledger/ledger-relative-path.ts'
import { clipRelativePath } from '../reconcile/clip-relative-path.ts'
import { buildLedger } from './build-ledger.ts'
import { commitWikiAndLedger } from './commit-wiki-and-ledger.ts'
import { ledgerFileText } from './ledger-file-text.ts'
import type { PublishApprovedClipInput } from './publish-approved-clip-input.ts'
import { publishCommittedClip } from './publish-committed-clip.ts'
import { recordApprovedPublish } from './record-approved-publish.ts'

/** Steps 9-11 for an approved diff: one atomic wiki+ledger commit, publication
 * to origin/main before local integration, then clip reconciliation
 * (SPEC:394-433). Returns the sha origin/main carries.
 *
 * The ledger records page paths, the spelling every earlier ledger carries,
 * while the commit stages the same files by their repository paths.
 *
 * A commit a hook refuses is recorded as approved, so a later run can finish it
 * (resumeRefusedPublish). */
export const publishApprovedClip = async (
  repositories: Repositories,
  clip: Clip,
  input: PublishApprovedClipInput,
): Promise<string> => {
  const ledger = await buildLedger({
    clip,
    clipSourcePath: clipRelativePath(repositories.clips, clip.directory),
    clipRepoCommit: input.clipRepoCommit,
    brainBaseCommit: input.baseSha,
    pagesTouched: input.validatedPaths.map(
      (path) => wikiPagePath(path) ?? path,
    ),
    pagesRead: input.pagesRead,
    identity: input.identity,
  })
  const commitSha = await commitWikiAndLedger({
    worktree: input.worktree,
    validatedPaths: input.validatedPaths,
    ledgerPath: ledgerRelativePath(ledger.clipId),
    ledgerText: await ledgerFileText(repositories.brain, ledger),
    subject: instanceCommitMessage({
      kind: 'publish',
      clipId: clip.metadata.clip_id,
    }),
  }).catch(async (error: unknown) => {
    if (error instanceof GitCommitFailedError)
      await recordApprovedPublish(input.worktree, clip.metadata.clip_id)
    throw error
  })
  return publishCommittedClip(repositories, clip, input.worktree, commitSha)
}
