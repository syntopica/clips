import { isTemporaryWorkerError } from './is-temporary-worker-error.ts'
import type { WorkerJobState } from './worker-job-state.ts'
import { workerRequest } from './worker-request.ts'

/** A job's state, or null when the coordinator cannot be asked just now. Any
 * other refusal throws. */
export const readWorkerJobState = async (
  jobId: string,
): Promise<WorkerJobState | null> => {
  try {
    return (await workerRequest(
      'GET',
      `/v1/jobs/${encodeURIComponent(jobId)}`,
    )) as WorkerJobState
  } catch (error) {
    if (isTemporaryWorkerError(error)) return null
    throw error
  }
}
