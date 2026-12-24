import { runCommand } from '../harvest/run-command.ts'

/** One agy process: its output, or the error it ended with. A prompt over the
 * system's limit on one argument throws before there is a promise to catch, so
 * both are caught here. A process that never started has printed nothing, and
 * its error's message can hold the whole command line, so the code speaks. */
export const runAgy = async (
  args: readonly string[],
  timeout: number,
): Promise<unknown> => {
  try {
    return await runCommand('agy', args, {
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
      timeout,
      killSignal: 'SIGKILL',
    })
  } catch (error) {
    const { syscall, code } = error as NodeJS.ErrnoException
    return syscall?.startsWith('spawn') === true
      ? { stderr: `agy could not be started: ${String(code)}` }
      : error
  }
}
