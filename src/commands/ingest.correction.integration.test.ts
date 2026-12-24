import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { BRAIN_ENGINE_PRESENT } from './brain-engine-present.ts'
import { CLIP_RELATIVE } from './ingest-test-clip-relative.ts'
import { correctDraft } from './ingest-test-correct-draft.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { PAGE } from './ingest-test-page.ts'
import { SCRIPTED_IDENTITY } from './ingest-test-scripted-identity.ts'

const CORRECTED = PAGE_BODY.replaceAll('scripted synthesizer', 'second pass')
const PENDING = 'clips/pending'
const FIRST = 'reason 1'
const CORRECTED_LINE = 'A page written by the second pass.'

const recordedReasons = (clips: string): string[] => {
  const recorded = JSON.parse(
    readFileSync(join(clips, CLIP_RELATIVE, 'rejections.json'), 'utf8'),
  ) as { reason: string }[]
  return recorded.map(({ reason }) => reason)
}

// The fixture copies the real index generator out of a brain checkout.
describe.skipIf(!BRAIN_ENGINE_PRESENT)(
  'clips ingest - a refused draft is corrected once',
  () => {
    it('publishes the correction the second review approves', async () => {
      const { paths, exit, inputs, diffs } = await correctDraft({
        body: CORRECTED,
      })
      expect(exit).toBe(0)
      expect(inputs).toHaveLength(2)
      expect(inputs[0]?.correction).toBeUndefined()
      expect(inputs[1]?.correction).toEqual({
        author: 'worker:claude/x',
        pages: [PAGE],
      })
      expect(inputs[1]?.guidance).toContain(FIRST)
      expect(diffs[1]).toContain(CORRECTED_LINE)
      expect(git(paths.brainOrigin, 'show', `main:${PAGE}`)).toContain(
        CORRECTED_LINE,
      )
      // The root map is derived again, from the page that was approved.
      expect(git(paths.brainOrigin, 'show', 'main:index.md')).toContain(
        'What the second pass wrote.',
      )
      expect(git(paths.clips, 'ls-files', PENDING)).toBe('')
    })

    it('records one rejection with both reasons when it is refused again', async () => {
      const { paths, exit, diffs } = await correctDraft({
        body: CORRECTED,
        secondVerdict: 'skip',
      })
      expect(exit).toBe(0)
      expect(diffs).toHaveLength(2)
      expect(recordedReasons(paths.clips)).toEqual([
        'reason 1 After a correction of that draft: reason 2',
      ])
    })

    it('keeps the first refusal when the second review escalates', async () => {
      const { paths } = await correctDraft({
        body: CORRECTED,
        secondVerdict: 'claude',
      })
      expect(recordedReasons(paths.clips)).toEqual([FIRST])
    })

    it.each([
      ['changed nothing', {}],
      [
        'came from another author',
        {
          body: CORRECTED,
          result: {
            identity: { ...SCRIPTED_IDENTITY, model: 'worker:codex/x' },
          },
        },
      ],
      ['escalated', { result: { needsClaude: true, reason: 'no answer' } }],
      ['does not validate', { body: 'no frontmatter\n' }],
    ])(
      'does not review a correction that %s, and the clip stays pending',
      async (_name, given) => {
        const { paths, inputs, diffs } = await correctDraft(given)
        expect(inputs).toHaveLength(2)
        expect(diffs).toHaveLength(1)
        expect(recordedReasons(paths.clips)).toEqual([FIRST])
        expect(git(paths.clips, 'ls-files', PENDING)).toContain('metadata.json')
      },
    )

    it('takes the word of a person at the gate', async () => {
      const { paths, inputs } = await correctDraft({ automatic: false })
      expect(inputs).toHaveLength(1)
      expect(recordedReasons(paths.clips)).toEqual([FIRST])
    })
  },
)
