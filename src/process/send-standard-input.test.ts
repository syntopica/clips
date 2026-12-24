import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { runCursorAgent } from '../cursor/run-cursor-agent.ts'
import { runGitWithInput } from '../git/run-git-with-input.ts'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { sendStandardInput } from './send-standard-input.ts'

const LARGE = 'x'.repeat(200_000)

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('sendStandardInput', () => {
  it('gives the child the whole text', async () => {
    const running = promisify(execFile)('wc', ['-c'])
    sendStandardInput(running.child, LARGE)

    expect((await running).stdout.trim()).toBe('200000')
  })

  it('outlives a cursor-agent that exits without reading', async () => {
    const bin = fakeCommand('cursor-agent', 'exit 3')
    vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)

    expect((await runCursorAgent([], LARGE, 10_000)).failed).toBe(true)
  })

  it('outlives a git that refuses its arguments', async () => {
    const result = await runGitWithInput(
      temporaryDir('clips-stdin-'),
      ['cat-file', '--no-such-option'],
      LARGE,
    )

    expect(result.exitCode).not.toBe(0)
  })
})
