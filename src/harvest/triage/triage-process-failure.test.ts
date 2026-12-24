import { chmodSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { captureStderr } from '../../testing/capture-stderr.ts'
import { temporaryDir } from '../../testing/temporary-dir.ts'
import { withFixtureSyntopicaConfig } from '../../testing/with-fixture-syntopica-config.ts'
import { agyTriageRunner } from './run-triage-agy.ts'
import { runTriageCodex } from './run-triage-codex.ts'
import type { TriageRunner } from './triage-runner.ts'

const BATCH = '1\tA harvested title\ta harvested title'

/** Runs one batch against a fake CLI and returns what reached stderr. */
const failureOf = async (
  runner: TriageRunner,
  script: string | null,
): Promise<string> => {
  const bin = temporaryDir('clips-fake-cli-')
  if (script !== null) {
    const path = join(bin, runner === runTriageCodex ? 'codex' : 'agy')
    writeFileSync(path, `#!/bin/sh\n${script}\n`)
    chmodSync(path, 0o755)
  }
  vi.stubEnv('PATH', bin)
  const { stderr } = await captureStderr(async () => {
    const answer = await withFixtureSyntopicaConfig(async () =>
      runner.run(BATCH),
    )
    return answer === null ? 0 : 1
  })
  expect(stderr).not.toContain('harvested title')
  return stderr
}

describe('a classification process that answers nothing says why', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const agy = agyTriageRunner('model-a')

  it.each<[string, TriageRunner, string | null, string]>([
    [
      'codex failing',
      runTriageCodex,
      'echo "no such model" >&2; exit 2',
      'codex classified nothing: no such model\n',
    ],
    [
      'codex echoing the batch before its error',
      runTriageCodex,
      'echo "$2" >&2; echo "ERROR: no such model" >&2; exit 2',
      'codex classified nothing: ERROR: no such model\n',
    ],
    [
      'codex exiting clean without an answer',
      runTriageCodex,
      'exit 0',
      'codex classified nothing: it said nothing (exit 0)\n',
    ],
    [
      'codex out of credits',
      runTriageCodex,
      'echo "Your workspace is out of credits. Ask your workspace owner to refill." >&2; exit 1',
      'codex classified nothing: the workspace is out of credits\n',
    ],
    [
      'agy failing',
      agy,
      'echo boom >&2; exit 1',
      'agy classified nothing: boom\n',
    ],
    [
      'agy output that tries to forge a log line',
      agy,
      String.raw`printf 'boom\n\033[2Jtriage written\n' >&2; exit 1`,
      'agy classified nothing: boom triage written\n',
    ],
    [
      'agy missing',
      agy,
      null,
      'agy classified nothing: it said nothing (ENOENT)\n',
    ],
    [
      'agy answering outside its envelope',
      agy,
      'echo nonsense',
      'agy classified nothing: no readable answer in its output: nonsense\n',
    ],
  ])('%s', async (_name, runner, script, expected) => {
    await expect(failureOf(runner, script)).resolves.toBe(expected)
  })
})
