import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { preflightRepository } from '../preflight/preflight-repository.ts'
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

/** Leaves a commit on the ingest branch and moves HEAD off it, back to base. */
const detachingSynthesizer: Synthesizer = {
  synthesize: async (input) => {
    writeFileSync(join(input.worktree, 'topics/unreviewed.md'), '# No\n')
    git(input.worktree, 'add', '-A')
    git(input.worktree, 'commit', '-qm', 'feat: unreviewed')
    git(input.worktree, 'checkout', '-q', '--detach', 'HEAD^')
    return written.synthesize(input)
  },
}

/** Commits, forges the approval, and dies. */
const failingSynthesizer: Synthesizer = {
  synthesize: async (input) => {
    await committingSynthesizer.synthesize(input)
    throw new Error('transport died')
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

    it('publishes only the reviewed commit from a detached worktree', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const before = git(brainOrigin, 'rev-parse', 'main')
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: detachingSynthesizer,
        grader: null,
        reviewer: verdictReviewer('apply'),
      })
      expect(git(brainOrigin, 'rev-parse', 'main^')).toBe(before)
      expect(
        git(brainOrigin, 'ls-tree', '-r', '--name-only', 'main'),
      ).not.toContain('unreviewed.md')
    })

    it('drops an approval forged by a synthesizer that then failed', async () => {
      const { brain, clips } = fixture()
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: failingSynthesizer,
        grader: null,
        reviewer: verdictReviewer('apply'),
      }).catch(() => undefined)
      expect(git(brain, 'for-each-ref', 'refs/approved-publishes')).toBe('')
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
      expect(await preflightRepository(brain)).toEqual({ ok: true })
      expect(git(brain, 'for-each-ref', 'refs/approved-publishes')).toBe('')
    })
  },
)
