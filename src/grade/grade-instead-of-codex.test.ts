import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { gradeInsteadOfCodex } from './grade-instead-of-codex.ts'
import type { GradeRunner } from './grade-runner.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

const REFUSED =
  "codex is out of credits and the fallback cannot take this page: evidence is 2 KB across 1 sources, over this transport's 1 KB ceiling"

it.each([
  [2048, 1, REFUSED],
  [1024, 0, ''],
])(
  'checks %i bytes of evidence against the ceiling of the grader standing in',
  async (bytes, exitCode, tail) => {
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    const root = temporaryDir('clips-instead-')
    writeTestFiles(root, { 'clip.md': 'x'.repeat(bytes) })
    const run = vi.fn<GradeRunner['run']>().mockResolvedValue({
      exitCode: 0,
      lastMessage: 'graded',
      stderrTail: '',
    })

    const result = await gradeInsteadOfCodex(
      { evidenceCeilingBytes: 1024, run },
      'codex is out of credits',
      [root, join(root, 'a.md'), [join(root, 'clip.md')], new Map()],
    )

    expect(result.exitCode).toBe(exitCode)
    expect(run).toHaveBeenCalledTimes(1 - exitCode)
    expect(result.stderrTail).toContain(tail)
  },
)
