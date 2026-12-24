import type { TriageProcessError } from './triage-process-error.ts'

/** Say on stderr why a classification process gave its batch no answer.
 *
 * `said` is what the process itself reported. When it said nothing, the exit
 * code, signal or spawn error stands in. Never the error's own message: it
 * starts with the whole command line, prompt and batch included. */
export const reportTriageProcessFailure = (
  transport: string,
  error: unknown,
  said: string,
): void => {
  const { code, signal } = (error ?? {}) as TriageProcessError
  const reason =
    said === ''
      ? `it said nothing (${String(code ?? signal ?? 'exit 0')})`
      : said
  process.stderr.write(`${transport} classified nothing: ${reason}\n`)
}
