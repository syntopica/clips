import { describe, expect, it, vi } from 'vitest'
import { git } from '../testing/git.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { PAGE } from './ingest-test-page.ts'
import { rerun } from './ingest-test-rerun.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - a clip published by a run that then stopped',
  () => {
    it('grades the created page when a later run reconciles it', async () => {
      const { brain, clips } = fixture()
      const before = git(clips, 'rev-parse', 'HEAD')
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: null,
        reviewer: verdictReviewer('apply'),
      })
      // The clips repository as it was before the reconciliation.
      git(clips, 'reset', '-q', '--hard', before)
      git(clips, 'push', '-q', '--force', 'origin', 'HEAD:main')

      const grade = vi.fn().mockResolvedValue(0)
      const { synthesize, output } = await rerun({ brain, clips }, { grade })

      expect(output).toContain(': reconciled')
      expect(synthesize).not.toHaveBeenCalled()
      expect(grade).toHaveBeenCalledWith(brain, clips, [PAGE], 'scripted-model')
    })

    it('grades on the next run what a stopped run had published', async () => {
      const { brain, clips } = fixture()
      const stopped = vi.fn().mockRejectedValue(new Error('killed'))
      await expect(
        ingestInInstance({ brain, clips }, options, {
          synthesizer: writingSynthesizer(PAGE_BODY),
          grader: { grade: stopped },
          reviewer: verdictReviewer('apply'),
        }),
      ).rejects.toThrow('killed')

      const grade = vi.fn().mockResolvedValue(0)
      await rerun({ brain, clips }, { grade })
      await rerun({ brain, clips }, { grade })

      expect(grade.mock.calls).toEqual([
        [brain, clips, [PAGE], 'scripted-model'],
      ])
    })

    it('keeps the grade owed while the grading run fails', async () => {
      const { brain, clips } = fixture()
      const failed = vi.fn().mockResolvedValue(1)
      await ingestInInstance({ brain, clips }, options, {
        synthesizer: writingSynthesizer(PAGE_BODY),
        grader: { grade: failed },
        reviewer: verdictReviewer('apply'),
      })

      const grade = vi.fn().mockResolvedValue(0)
      await rerun({ brain, clips }, { grade: failed })
      await rerun({ brain, clips }, { grade })
      await rerun({ brain, clips }, { grade })

      expect(failed).toHaveBeenCalledTimes(2)
      expect(grade.mock.calls).toEqual([
        [brain, clips, [PAGE], 'scripted-model'],
      ])
    })
  },
)
