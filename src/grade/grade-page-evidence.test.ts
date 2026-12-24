import { mkdirSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { gradePage } from './grade-page.ts'
import type { GradeRunner } from './grade-runner.ts'
import { readInlineSources } from './read-inline-sources.ts'

const URL = 'https://example.com/an-article'
const CLEAN = JSON.stringify({
  unsupported: [],
  uncheckable: [],
  misattributed: [],
  claims_checked: 1,
  summary: 'Traced.',
  verdict: 'clean',
})

describe('the evidence gradePage hands over', () => {
  let brain = ''

  const grade = async (
    entry: string,
    clips: Clip[] = [],
    run: GradeRunner['run'] = vi
      .fn()
      .mockResolvedValue({ exitCode: 0, lastMessage: CLEAN, stderrTail: '' }),
  ) => {
    writeTestFiles(brain, {
      'topics/a.md': `---\nsources:\n  - ${entry}\n  - sources/note.md\n---\nBody [S1].\n`,
    })
    const graded = await gradePage(brain, 'topics/a.md', clips, {
      evidenceCeilingBytes: 1_000_000,
      run,
    })
    return { graded, run }
  }

  beforeEach(() => {
    const outside = temporaryDir('clips-outside-')
    writeTestFiles(outside, { 'secret.txt': 'a key' })
    brain = temporaryDir('clips-evidence-')
    writeTestFiles(brain, { 'sources/note.md': 'a note' })
    mkdirSync(join(brain, 'sources', 'folder'))
    symlinkSync(
      join(outside, 'secret.txt'),
      join(brain, 'sources', 'linked.md'),
    )
  })

  it.each(['sources/linked.md', 'sources/folder', 'sources/gone.md'])(
    'leaves out %s and says that one of the two is missing',
    async (entry) => {
      const { graded, run } = await grade(entry)

      expect(graded).toMatchObject({ citedUrls: 2, evidenceClips: 1 })
      expect(vi.mocked(run).mock.calls[0]?.[2]).toEqual([
        join(brain, 'sources', 'note.md'),
      ])
    },
  )

  it.each(['private', 'restricted'])(
    'refuses a page that cites a %s clip',
    async (sensitivity) => {
      const { graded, run } = await grade(URL, [
        {
          kind: 'clip',
          directory: join(brain, 'clip'),
          bucket: 'processed',
          metadata: { normalized_url: URL, sensitivity },
        } as Clip,
      ])

      expect(graded.failure).toContain('marked private or restricted')
      expect(run).not.toHaveBeenCalled()
    },
  )

  it('does not take the message of a run that failed', async () => {
    const { graded } = await grade(
      'sources/note.md',
      [],
      vi.fn().mockResolvedValue({
        exitCode: 137,
        lastMessage: CLEAN,
        stderrTail: 'killed',
      }),
    )

    expect(graded).toMatchObject({
      result: null,
      failure: 'grader exited 137: killed',
    })
  })

  it('fails on a source that cannot be read', async () => {
    await expect(
      readInlineSources(brain, new Map([[join(brain, 'sources'), ['S1']]])),
    ).rejects.toThrow('EISDIR')
  })
})
