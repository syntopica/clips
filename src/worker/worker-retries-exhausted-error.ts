/** Every key this content may be submitted under is already consumed. It says
 * nothing about the next piece of content, so a run can go on past it. */
export class WorkerRetriesExhaustedError extends Error {
  constructor() {
    super('worker job retries exhausted for this content')
    this.name = 'WorkerRetriesExhaustedError'
  }
}
