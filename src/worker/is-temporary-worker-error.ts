import { WorkerRequestError } from './worker-request-error.ts'

/** Whether an error only says the coordinator could not answer just now. */
export const isTemporaryWorkerError = (
  error: unknown,
): error is WorkerRequestError =>
  error instanceof WorkerRequestError && error.temporary
