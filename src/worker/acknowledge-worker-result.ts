import { isTemporaryWorkerError } from './is-temporary-worker-error.ts'
import { workerRequest } from './worker-request.ts'

/** Acknowledge a result row, or decline it.
 *
 * A coordinator that goes away between the answer and the acknowledgement does
 * not cost the answer: it is already here, and an unacknowledged row is only
 * kept a little longer on the other side. */
export const acknowledgeWorkerResult = async (
  jobId: string,
  resultId: string,
  decline: boolean,
): Promise<void> => {
  try {
    await workerRequest('POST', `/v1/jobs/${encodeURIComponent(jobId)}/ack`, {
      result_id: resultId,
      decline,
    })
  } catch (error) {
    if (!isTemporaryWorkerError(error)) throw error
    process.stderr.write(`${error.message}; the result is used anyway\n`)
  }
}
