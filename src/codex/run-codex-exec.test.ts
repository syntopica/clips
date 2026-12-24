import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isCodexOutOfCredits } from '../harvest/triage/is-codex-out-of-credits.ts'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { runCodexExec } from './run-codex-exec.ts'

const WALL =
  'Your workspace is out of credits. Ask your workspace owner to refill in order to continue.'

/** Runs a codex that prints one event and leaves by `ending`, and returns the
 * run and the temporary directory it was given. */
const runWith = async (event: object, ending: string) => {
  const seen = join(temporaryDir('clips-codex-exec-'), 'schema-path')
  const bin = fakeCommand(
    'codex',
    `for argument; do case "$argument" in */output-schema.json) echo "$argument" > ${seen};; esac; done
cat <<'EVENT'
${JSON.stringify(event)}
EVENT
${ending}`,
  )
  vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)
  const run = await runCodexExec.run('/worktree', 'prompt')
  return { run, scratch: dirname(readFileSync(seen, 'utf8').trim()) }
}

describe('runCodexExec', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    [{ type: 'error', message: WALL }, 'exit 0'],
    [{ type: 'turn.failed', error: { message: WALL } }, 'exit 1'],
  ])('reports a credit wall codex printed as %j, %s', async (event, ending) => {
    const { run } = await runWith(event, ending)

    expect(run.lastMessage).toBeNull()
    expect(isCodexOutOfCredits('', run.stderrTail)).toBe(true)
  })

  it('does not take the message from text codex only read', async () => {
    const { run } = await runWith(
      { type: 'item.completed', item: { type: 'agent_message', text: WALL } },
      'exit 0',
    )

    expect(run.stderrTail).toBe('')
  })

  it('removes its temporary directory', async () => {
    const { scratch } = await runWith({ type: 'turn.started' }, 'exit 0')

    expect(existsSync(scratch)).toBe(false)
  })
})
