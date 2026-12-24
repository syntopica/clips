import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { approveCommit } from '../publish/approve-commit.ts'
import type { Synthesizer } from '../synthesis/synthesizer.ts'
import { git } from '../testing/git.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { CLIP_ID } from './ingest-test-clip-id.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { rerun } from './ingest-test-rerun.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

const BRANCH = `ingest/${CLIP_ID}`
const written = writingSynthesizer(PAGE_BODY)

/** Commits a page itself, claims it is approved, and leaves another edit for
 * the reviewer to see. */
const committingSynthesizer: Synthesizer = {
  synthesize: async (input) => {
    const result = await written.synthesize(input)
    git(input.worktree, 'add', '-A')
    git(input.worktree, 'commit', '-qm', 'feat: unreviewed')
    await approveCommit(
      input.worktree,
      CLIP_ID,
      git(input.worktree, 'rev-parse', 'HEAD'),
    )
    writeFileSync(
      join(input.worktree, 'topics/hub.md'),
      '# Hub\n\nSee [[topics/test-topic]] now.\n',
    )
    return result
  },
}

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - what recovery may publish',
  () => {
    it('never publishes a commit the synthesizer made', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const before = git(brainOrigin, 'rev-parse', 'main')
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: committingSynthesizer,
        grader: null,
        reviewer: verdictReviewer('apply'),
      })
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
      const { output } = await rerun({ brain, clips })
      expect(output).toContain(`${BRANCH}: ahead of origin/main with no`)
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
    })

    it('resumes a push that was interrupted after its approval', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const tree = git(brain, 'rev-parse', 'main^{tree}')
      const tip = git(brain, 'commit-tree', tree, '-p', 'main', '-m', 'x')
      git(brain, 'branch', BRANCH, tip)
      await approveCommit(brain, CLIP_ID, tip)
      const { output } = await rerun({ brain, clips })
      expect(output).toContain(`recovered ${BRANCH}: publication resumed`)
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(tip)
      expect(git(brain, 'for-each-ref', 'refs/approved-publishes')).toBe('')
    })
  },
)
