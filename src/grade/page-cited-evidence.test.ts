import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { GRADE_MARKER_AND_OUTPUT_INSTRUCTION } from './grade-marker-and-output-instruction.ts'
import { gradePage } from './grade-page.ts'
import { gradePrompt } from './grade-prompt.ts'
import { inlineGradePrompt } from './inline-grade-prompt.ts'
import { pageCitedEvidence } from './page-cited-evidence.ts'
import { readInlineSources } from './read-inline-sources.ts'

const URL = 'https://example.com/an-article'

describe('pageCitedEvidence', () => {
  let brain = ''
  let clips: Clip[] = []
  let page = ''

  beforeAll(() => {
    brain = temporaryDir('clips-cited-')
    page = [
      '---',
      'sources:',
      '  - capture archive clip 12',
      '  - sources/gone.md',
      '  - sources/note.md',
      `  - ${URL} (clipped 2026-07-27)`,
      '---',
      'Body [S4].',
    ].join('\n')
    writeTestFiles(brain, {
      'a.md': page,
      'sources/note.md': 'a note',
      'clip/index.md': 'an article',
    })
    clips = [
      {
        kind: 'clip',
        directory: join(brain, 'clip'),
        bucket: 'processed',
        metadata: { normalized_url: URL },
        state: { status: 'processed' },
      } as Clip,
    ]
  })

  it('keeps the position of each file in the list and counts the missing one', () => {
    expect(pageCitedEvidence(brain, page, clips)).toEqual({
      cited: 3,
      resolved: 2,
      markers: new Map([
        [join(brain, 'sources', 'note.md'), ['S3']],
        [join(brain, 'clip', 'index.md'), ['S4']],
      ]),
    })
  })

  it('heads each inline source with its marker, under the rules codex gets', async () => {
    const { markers } = pageCitedEvidence(brain, page, clips)
    const prompt = inlineGradePrompt(
      'Body [S4].',
      await readInlineSources(brain, markers),
    )

    expect(prompt).toContain('=== SOURCE [S3]: sources/note.md ===\na note')
    expect(prompt).toContain('=== SOURCE [S4]: clip/index.md ===\nan article')
    expect(prompt).toContain(GRADE_MARKER_AND_OUTPUT_INSTRUCTION)
    expect(gradePrompt('a.md', [])).toContain(
      GRADE_MARKER_AND_OUTPUT_INSTRUCTION,
    )
  })

  it('reports the shortfall, and a runner that throws, as an ungraded page', async () => {
    const graded = await gradePage(brain, 'a.md', clips, {
      evidenceCeilingBytes: 1_000_000,
      run: async () => Promise.reject(new Error('worker refused the job')),
    })

    expect(graded).toEqual({
      page: 'a.md',
      citedUrls: 3,
      evidenceClips: 2,
      exempt: false,
      result: null,
      failure: 'grader could not run: worker refused the job',
      retryable: true,
    })
  })
})
