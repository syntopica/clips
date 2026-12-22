import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { git } from '../testing/git.ts'
import { installCommitMessageHook } from '../testing/install-commit-message-hook.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { CLIP_ID } from './ingest-test-clip-id.ts'
import { CLIP_RELATIVE } from './ingest-test-clip-relative.ts'
import { discardKeptWorktree } from './ingest-test-discard-kept-worktree.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

const CLIPS_PENDING = 'clips/pending'
const REJECTIONS_FILE = 'rejections.json'
const REJECTION = 'scripted rejection'

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - the review gate rejects a draft',
  () => {
    it('leaves a skipped clip pending and the brain untouched', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const before = git(brainOrigin, 'rev-parse', 'main')
      const exit = await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: null,
        reviewer: verdictReviewer('skip'),
      })
      expect(exit).toBe(0)
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
      expect(git(clips, 'ls-files', CLIPS_PENDING)).toContain('metadata.json')
    })

    it('keeps the reviewer reason on a skipped clip and pushes it', async () => {
      const { brain, clips } = fixture()
      installCommitMessageHook(clips)
      const exit = await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: null,
        reviewer: verdictReviewer('skip'),
      })
      expect(exit).toBe(0)
      const recorded: unknown = JSON.parse(
        readFileSync(join(clips, CLIP_RELATIVE, REJECTIONS_FILE), 'utf8'),
      )
      expect(recorded).toMatchObject([{ reason: REJECTION }])
      expect(git(clips, 'ls-files', CLIPS_PENDING)).toContain(REJECTIONS_FILE)
      expect(git(clips, 'status', '--short')).toBe('')
    })

    it('reports the branch a skipped run kept instead of dying inside git', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const first = await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: null,
        reviewer: verdictReviewer('skip'),
      })
      expect(first).toBe(0)
      // Without a recorded rejection nothing says the draft was turned down, so
      // clearing the branch stays a person's decision.
      git(clips, 'rm', '-q', join(CLIP_RELATIVE, REJECTIONS_FILE))
      git(clips, 'commit', '-qm', 'chore: drop the rejection history')
      git(clips, 'push', '-q')

      const before = git(brainOrigin, 'rev-parse', 'main')
      const written: string[] = []
      const stdout = vi
        .spyOn(process.stdout, 'write')
        .mockImplementation((chunk: string | Uint8Array) => {
          written.push(String(chunk))
          return true
        })
      let exit: number
      try {
        // Re-running the same clip without the operator's cleanup used to reach
        // `git worktree add -b` and end the whole batch on `fatal: a branch named
        // 'ingest/<clip_id>' already exists`, before any synthesis.
        exit = await ingestInInstance({ brain, clips }, options, {
          synthesizer: {
            synthesize: () => {
              throw new Error('synthesis must not run on a kept branch')
            },
          },
          grader: null,
          reviewer: verdictReviewer('apply'),
        })
      } finally {
        stdout.mockRestore()
      }

      // 2, not 0: the clip stopped, which is the code that already means a clip
      // wants a person. What changed is that the run reaches its own summary
      // rather than throwing out of git.
      expect(exit).toBe(2)
      expect(written.join('')).toContain(
        `ingest/${CLIP_ID} kept by an earlier run`,
      )
      // The refused synthesis is a draft commit now, not a kept checkout.
      expect(written.join('')).toContain(
        `update-ref -d refs/ingest-drafts/${CLIP_ID}`,
      )
      expect(git(brain, 'worktree', 'list')).not.toContain('brain-ingest-')
      expect(
        git(
          brain,
          'diff',
          '--name-only',
          `ingest/${CLIP_ID}`,
          `refs/ingest-drafts/${CLIP_ID}`,
        ),
      ).not.toBe('')
      expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)
      expect(git(clips, 'ls-files', CLIPS_PENDING)).toContain('metadata.json')

      discardKeptWorktree(brain)
    })

    it('archives a rejected draft and writes the clip again with the reason', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const before = git(brainOrigin, 'rev-parse', 'main')
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: null,
        reviewer: verdictReviewer('skip'),
      })
      const draft = git(brain, 'rev-parse', `refs/ingest-drafts/${CLIP_ID}`)
      const guidances: string[] = []
      const writer = writingSynthesizer(PAGE_BODY)
      const exit = await ingestInInstance({ brain, clips }, options, {
        synthesizer: {
          synthesize: async (request) => {
            guidances.push(request.guidance)
            return writer.synthesize(request)
          },
        },
        grader: null,
        reviewer: verdictReviewer('apply'),
      })
      expect(exit).toBe(0)
      expect(guidances.join('')).toContain(REJECTION)
      expect(git(brainOrigin, 'rev-parse', 'main')).not.toBe(before)
      expect(git(clips, 'ls-files', CLIPS_PENDING)).toBe('')
      expect(
        git(
          brain,
          'for-each-ref',
          '--format=%(objectname)',
          'refs/archived-ingest-drafts',
        ).trim(),
      ).toBe(draft.trim())
      expect(git(brain, 'for-each-ref', 'refs/ingest-drafts').trim()).toBe('')
    })

    it('routes a clip to needs-claude once the reviewer has rejected five drafts', async () => {
      const { brain, clips } = fixture()
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await ingestInInstance({ brain, clips }, options, {
          synthesizer: writingSynthesizer(PAGE_BODY),
          grader: null,
          reviewer: verdictReviewer('skip'),
        })
      }
      expect(git(clips, 'ls-files', 'clips/needs-claude')).toContain(
        REJECTIONS_FILE,
      )
      expect(git(clips, 'ls-files', CLIPS_PENDING)).toBe('')
    })
  },
)
