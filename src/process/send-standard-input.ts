import type { ChildProcess } from 'node:child_process'

/** Give a child process its whole standard input and close it.
 *
 * A child that ends before it has read everything breaks the pipe, and the
 * stream reports that as an `error` event no try/catch around the child's
 * promise receives: unheard, it ended the program, and with it an ingest run
 * over one failed Cursor call. It is ignored because the exit code already
 * tells the caller what happened. */
export const sendStandardInput = (child: ChildProcess, text: string): void => {
  child.stdin?.on('error', () => undefined)
  child.stdin?.end(text)
}
