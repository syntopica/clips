import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { runCommand } from '../run-command.ts'
import type { CodexRun } from './codex-run.ts'
import { codexTriageArguments } from './codex-triage-arguments.ts'
import type { CodexTriageFailure } from './codex-triage-failure.ts'
import { triageOutputSchema } from './triage-output-schema.ts'

/** Run codex once on a prompt, with `scratch` as its root, and return its final
 * message and everything it printed. A failure is returned, not thrown: codex
 * does not always exit non-zero on the credit wall, so the caller reads the
 * output either way. */
export const runCodexIn = async (
  scratch: string,
  prompt: string,
  topics: readonly string[],
): Promise<CodexRun> => {
  const schemaPath = join(scratch, 'output-schema.json')
  const lastMessagePath = join(scratch, 'last-message.json')
  await writeFile(schemaPath, JSON.stringify(triageOutputSchema(topics)))
  const pending = runCommand(
    'codex',
    codexTriageArguments(prompt, scratch, schemaPath, lastMessagePath),
    {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
      timeout: 10 * 60 * 1000,
      killSignal: 'SIGKILL',
    },
  )
  pending.child.stdin?.end()
  const printed = await pending.then(
    ({ stdout, stderr }) => ({ stdout, stderr, processError: null }),
    (error: unknown) => {
      const { stdout, stderr } = error as CodexTriageFailure
      return {
        stdout: stdout ?? '',
        stderr: stderr ?? '',
        processError: error,
      }
    },
  )
  const message = await readFile(lastMessagePath, 'utf8').catch(() => null)
  return { ...printed, message }
}
