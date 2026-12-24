import { stripControlCharacters } from '../../clips/strip-control-characters.ts'
import type { TriageProcessError } from './triage-process-error.ts'

/** Say on stderr why a classification process gave its batch no answer.
 *
 * `said` is what the process itself reported. When it said nothing, the exit
 * code, signal or spawn error stands in. Never the error's own message: it
 * starts with the whole command line, prompt and batch included. A harvested
 * title can reach either stream, so the reason is kept to one line that cannot
 * pass for another log entry. */
export const reportTriageProcessFailure = (
  transport: string,
  error: unknown,
  said: string,
): void => {
  const { code, signal } = (error ?? {}) as TriageProcessError
  const reason =
    said === ''
      ? `it said nothing (${String(code ?? signal ?? 'exit 0')})`
      : stripControlCharacters(said.replaceAll(/\s+/gu, ' '))
  process.stderr.write(`${transport} classified nothing: ${reason}\n`)
}
