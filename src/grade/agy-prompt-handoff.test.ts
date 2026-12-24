import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CodexRunResult } from '../codex/codex-run-result.ts'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { agyGradeRunner } from './run-agy-grade.ts'

describe('agyGradeRunner', () => {
  let root = ''

  const gradeWith = async (evidenceBytes: number): Promise<CodexRunResult> => {
    writeTestFiles(root, {
      'a.md': 'Body.',
      'clip.md': 'x'.repeat(evidenceBytes),
    })
    const clip = join(root, 'clip.md')
    return agyGradeRunner('fine').run(
      root,
      join(root, 'a.md'),
      [clip],
      new Map([[clip, ['S1']]]),
    )
  }
  const flags = (): string => readFileSync(join(root, 'flags'), 'utf8')

  beforeEach(() => {
    root = temporaryDir('clips-agy-handoff-')
    const bin = fakeCommand(
      'agy',
      `shift 2; echo "$@" > ${join(root, 'flags')}; echo '{"structured_output":{"a":1}}'`,
    )
    vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('inlines a small evidence set, with no permission to use tools', async () => {
    expect(await gradeWith(1024)).toMatchObject({
      exitCode: 0,
      lastMessage: '{"a":1}',
    })
    expect(flags()).toContain('--mode plan')
    expect(flags()).not.toContain('--dangerously-skip-permissions')
  })

  // One argument may be 128 KiB on Linux, whatever the whole list may hold.
  it.runIf(process.platform === 'linux')(
    'refuses a prompt Linux does not take as one argument, and never starts agy',
    async () => {
      const run = await gradeWith(200 * 1024)

      expect(run.exitCode).toBe(1)
      expect(run.stderrTail).toContain('grade it with codex')
      expect(existsSync(join(root, 'flags'))).toBe(false)
    },
  )
})
