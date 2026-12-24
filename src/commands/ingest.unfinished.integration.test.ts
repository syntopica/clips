import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import type { Synthesizer } from '../synthesis/synthesizer.ts'
import { git } from '../testing/git.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { CLIP_RELATIVE } from './ingest-test-clip-relative.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

const status = (clips: string): string =>
  (
    JSON.parse(
      readFileSync(join(clips, CLIP_RELATIVE, 'state.json'), 'utf8'),
    ) as { status: string }
  ).status

/** Nothing of the unfinished run may stand in the way of the next one. */
const nextRunPublishes = async (brain: string, clips: string) =>
  ingestInInstance({ brain, clips }, options, {
    synthesizer: writingSynthesizer(PAGE_BODY),
    grader: null,
    reviewer: verdictReviewer('apply'),
  })

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - work a transport did not finish',
  () => {
    it.each([
      ['pending', EXIT_CODE.clipsStopped],
      ['exhausted', EXIT_CODE.exhausted],
    ] as const)(
      'leaves a clip whose review ended as %s pending, with no rejection',
      async (verdict, exitCode) => {
        const { brain, clips, brainOrigin } = fixture()
        const before = git(brainOrigin, 'rev-parse', 'main')

        const exit = await ingestInInstance({ brain, clips }, options, {
          synthesizer: writingSynthesizer(PAGE_BODY),
          grader: null,
          reviewer: verdictReviewer(verdict),
        })

        expect(exit).toBe(exitCode)
        expect(status(clips)).toBe('pending')
        expect(existsSync(join(clips, CLIP_RELATIVE, 'rejections.json'))).toBe(
          false,
        )
        expect(git(brain, 'branch', '--list', 'ingest/*')).toBe('')
        expect(git(brainOrigin, 'rev-parse', 'main')).toBe(before)

        await nextRunPublishes(brain, clips)
        expect(git(brainOrigin, 'rev-parse', 'main')).not.toBe(before)
      },
    )

    it('drops the part of a page written before the quota ran out', async () => {
      const { brain, clips, brainOrigin } = fixture()
      const before = git(brainOrigin, 'rev-parse', 'main')
      const writer = writingSynthesizer('half a page')
      const quotaSpent: Synthesizer = {
        synthesize: async (input) => ({
          ...(await writer.synthesize(input)),
          skipped: true,
          exhausted: true,
        }),
      }

      const exit = await ingestInInstance({ brain, clips }, options, {
        synthesizer: quotaSpent,
        grader: null,
        reviewer: verdictReviewer('apply'),
      })

      expect(exit).toBe(EXIT_CODE.exhausted)
      expect(status(clips)).toBe('pending')
      expect(git(brain, 'branch', '--list', 'ingest/*')).toBe('')
      await nextRunPublishes(brain, clips)
      expect(git(brainOrigin, 'rev-parse', 'main')).not.toBe(before)
    })
  },
)
