import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'
import { fakeCommand } from '../testing/fake-command.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { agySynthesisRunner } from './run-agy-synthesis.ts'

afterEach(() => {
  vi.unstubAllEnvs()
})

it('hands agy its schema and removes the temporary directory', async () => {
  const seen = join(temporaryDir('clips-agy-synthesis-'), 'schema-path')
  const bin = fakeCommand(
    'agy',
    `while [ "$1" != --json-schema ]; do shift; done
test -s "$2" && echo "$2" > ${seen}
echo '{"structured_output":{"a":1}}'`,
  )
  vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)

  const run = await agySynthesisRunner('fine').run('/worktree', 'prompt')

  expect(run).toMatchObject({ exitCode: 0, lastMessage: '{"a":1}' })
  expect(existsSync(readFileSync(seen, 'utf8').trim())).toBe(false)
})
