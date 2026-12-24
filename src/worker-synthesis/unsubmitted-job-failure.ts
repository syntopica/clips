import { isTemporaryWorkerError } from '../worker/is-temporary-worker-error.ts'
import { WorkerRequestError } from '../worker/worker-request-error.ts'
import { WorkerRetriesExhaustedError } from '../worker/worker-retries-exhausted-error.ts'
import type { WorkerInferenceFailure } from './worker-inference-failure.ts'

/** What an error while submitting a job says about the clip.
 *
 * A coordinator that is away and a prompt whose keys are all consumed both
 * leave the clip pending and the run free to go on. A body over the
 * coordinator's limit (413) is about this clip, so it fails like any refusal.
 * Anything else, a rejected token or a malformed job, would meet every clip
 * alike and is thrown. */
export const unsubmittedJobFailure = (
  error: unknown,
  queue: string,
): WorkerInferenceFailure => {
  const passing =
    isTemporaryWorkerError(error) ||
    error instanceof WorkerRetriesExhaustedError
  if (passing)
    return { failure: `${queue}: ${error.message}`, interrupted: true }
  if (error instanceof WorkerRequestError && error.status === 413)
    return { failure: `${queue}: ${error.message}` }
  throw error
}
