import { unsubmittedJobFailure } from '../../worker-synthesis/unsubmitted-job-failure.ts'
import { submitWorkerJob } from '../../worker/submit-worker-job.ts'
import type { WorkerJobInput } from '../../worker/worker-job-input.ts'

/** Submit one batch, or say why it could not be and return null.
 *
 * The run goes on without this batch: an error here used to end the harvest,
 * and the verdicts of the batches before it were paid for and lost. A refusal
 * every batch would meet, such as a rejected token, still ends it. */
export const submitTriageJob = async (
  queue: string,
  job: Record<string, unknown> & WorkerJobInput,
): Promise<string | null> => {
  try {
    return await submitWorkerJob({ ...job, queue })
  } catch (error) {
    const { failure } = unsubmittedJobFailure(error, queue)
    process.stderr.write(`batch not submitted: ${failure}\n`)
    return null
  }
}
