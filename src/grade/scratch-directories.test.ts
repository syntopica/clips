import { mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { runAgyReview } from '../review/run-agy-review.ts'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { agyGradeRunner } from './run-agy-grade.ts'
import { runCodexGrade } from './run-codex-grade.ts'

describe('the scratch directory of a model run', () => {
  let root = ''
  let temporary = ''

  beforeEach(() => {
    root = temporaryDir('clips-scratch-')
    temporary = join(root, 'tmp')
    mkdirSync(temporary)
    writeTestFiles(root, { 'a.md': 'Body.' })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const grade = async (runner: typeof runCodexGrade): Promise<unknown> =>
    runner.run(root, join(root, 'a.md'), [], new Map())

  it.each([
    ['agy grade', 'agy', async () => grade(agyGradeRunner('fine'))],
    ['codex grade', 'codex', async () => grade(runCodexGrade)],
    ['agy review', 'agy', async () => runAgyReview('fine', 'prompt')],
  ])('is gone after an %s, whether it worked or not', async (_, name, run) => {
    for (const status of [0, 1]) {
      // Seen by the run itself, so the check below cannot pass on a directory
      // that was never made.
      const seen = join(root, `seen-${String(status)}`)
      const bin = fakeCommand(
        name,
        `ls "$TMPDIR" > ${seen}; echo '{}'; exit ${String(status)}`,
      )
      vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)
      vi.stubEnv('TMPDIR', temporary)
      await run()
      vi.unstubAllEnvs()

      expect(readdirSync(root)).toContain(`seen-${String(status)}`)
      expect(readdirSync(temporary)).toEqual([])
    }
  })
})
