import { mkdirSync, readdirSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeCommand } from '../../testing/fake-command.ts'
import { temporaryDir } from '../../testing/temporary-dir.ts'
import { withFixtureSyntopicaConfig } from '../../testing/with-fixture-syntopica-config.ts'
import { runCodexTriageBatch } from './run-codex-triage-batch.ts'
import { agyTriageRunner } from './run-triage-agy.ts'

const WALL =
  'ERROR: Your workspace is out of credits. Ask your workspace owner to refill in order to continue.'
const ANSWER =
  '{"verdicts":[{"id":0,"bucket":"ingest","topic":"other","reason":"why"}]}'

/** Writes what codex would to the file its `-o` option names. */
const codexAnswer = (text: string): string =>
  `for last; do :; done\nprintf '%s' '${text}' > "$last"`

describe('the triage command lines', () => {
  let scratchRoot = ''

  const withCommand = (command: string, script: string): void => {
    vi.stubEnv(
      'PATH',
      `${fakeCommand(command, script)}${delimiter}${process.env['PATH'] ?? ''}`,
    )
  }

  const codex = async (batch: string): ReturnType<typeof runCodexTriageBatch> =>
    withFixtureSyntopicaConfig(async () => runCodexTriageBatch(batch))

  beforeEach(() => {
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    scratchRoot = join(temporaryDir('triage-scratch-'), 'tmp')
    mkdirSync(scratchRoot)
    vi.stubEnv('TMPDIR', scratchRoot)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['codex', codexAnswer(ANSWER)],
    ['codex', 'exit 1'],
    ['agy', 'exit 0'],
    ['agy', 'exit 1'],
  ])('leave no directory behind: %s, %s', async (command, script) => {
    withCommand(command, script)
    await withFixtureSyntopicaConfig(async () =>
      command === 'codex'
        ? runCodexTriageBatch('0\tt\tt')
        : agyTriageRunner('any').run('0\tt\tt'),
    )

    expect(
      readdirSync(scratchRoot).filter((name) =>
        name.startsWith('clips-triage-'),
      ),
    ).toEqual([])
  })

  it('keep a valid codex answer whose output repeats the credit wording', async () => {
    withCommand('codex', `echo '${WALL}'\n${codexAnswer(ANSWER)}`)

    expect(await codex('0\tt\tt')).toEqual({
      message: ANSWER,
      outOfCredits: false,
    })
  })

  it('do not take the credit wording from a title codex repeats', async () => {
    const batch = `0\t${WALL}\tt`
    withCommand('codex', `printf 'user\\n%s\\n' '${batch}'\nexit 1`)

    expect(await codex(batch)).toEqual({ message: null, outOfCredits: false })
  })

  it('report the wall when codex gave no answer', async () => {
    withCommand('codex', `echo '${WALL}'`)

    expect(await codex('0\tt\tt')).toEqual({
      message: null,
      outOfCredits: true,
    })
  })
})
