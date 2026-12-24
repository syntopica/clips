import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { PROCESS_START_UNKNOWN } from './process-start-unknown.ts'
import type { PsFailure } from './ps-failure.ts'

/** The start time of a live process, null when no such process exists, or
 * `PROCESS_START_UNKNOWN` when `ps` could not say.
 *
 * `ps -o lstart=` prints a locale-independent fixed-width date under LC_ALL=C
 * and exits 1 with nothing on stderr for a dead pid. Any other failure - `ps`
 * missing, out of processes, an option it does not know - says nothing about
 * the process, and was once read as its death. */
export const processStartTime = async (pid: number): Promise<string | null> => {
  const execFileAsync = promisify(execFile)
  try {
    const { stdout } = await execFileAsync(
      'ps',
      ['-o', 'lstart=', '-p', String(pid)],
      { encoding: 'utf8', env: { ...process.env, LC_ALL: 'C' } },
    )
    const started = stdout.trim()
    return started === '' ? PROCESS_START_UNKNOWN : started
  } catch (error) {
    const { code, stderr } = error as PsFailure
    return code === 1 && (stderr ?? '').trim() === ''
      ? null
      : PROCESS_START_UNKNOWN
  }
}
