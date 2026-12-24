/** What one codex process left: its final message, both streams, and the error
 * it ended with. */
export type CodexRun = {
  message: string | null
  stdout: string
  stderr: string
  processError: unknown
}
