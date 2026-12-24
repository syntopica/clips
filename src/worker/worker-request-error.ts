/** A request the coordinator did not answer, or refused.
 *
 * `status` is the HTTP status of a refusal and null when no answer came at all.
 * `temporary` is what a caller decides on: a refused connection, a timeout and
 * a 5xx say the coordinator is down or restarting, not that the request was
 * wrong. */
export class WorkerRequestError extends Error {
  readonly status: number | null
  readonly temporary: boolean

  constructor(message: string, status: number | null, cause?: unknown) {
    super(message, { cause })
    this.name = 'WorkerRequestError'
    this.status = status
    this.temporary = status === null || status >= 500
  }
}
