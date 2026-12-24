import { expect } from 'vitest'
import { git } from '../testing/git.ts'
import { installCommitMessageHook } from '../testing/install-commit-message-hook.ts'
import { CLIP_ID } from './ingest-test-clip-id.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import type { RefusedPublishPaths } from './ingest-test-refused-publish-paths.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

/** A fixture whose clip was approved and whose brain commit a hook refused,
 * with the worktree that run kept. The refusing hook is still installed. */
export const refusedPublish = async (): Promise<RefusedPublishPaths> => {
  const paths = fixture()
  installCommitMessageHook(paths.brain, true)
  await expect(
    ingestInInstance(paths, options, {
      synthesizer: writingSynthesizer(PAGE_BODY),
      grader: null,
      reviewer: verdictReviewer('apply'),
    }),
  ).rejects.toThrow('staged but uncommitted')
  const entry = git(paths.brain, 'worktree', 'list', '--porcelain')
    .split('\n')
    .find((line) => line.startsWith('worktree ') && line.endsWith(CLIP_ID))
  return { ...paths, worktree: (entry ?? '').slice('worktree '.length) }
}
