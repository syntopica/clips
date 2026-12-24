import type { WorkerJobState } from '../worker/worker-job-state.ts'
import { pendingJobFailure } from './pending-job-failure.ts'
import type { WorkerInferenceFailure } from './worker-inference-failure.ts'

/** What a job that gave no answer says about the clip, read from its state.
 *
 * `lease_lost` means the node holding the job stopped renewing it: on
 * 2026-10-28 a session booted out a worker node for memory and the writing job
 * of a clip ended that way after its selection job had succeeded.
 * `no_eligible_executor` is decided at submission, once the exclusion leaves
 * the queue nobody, so nothing was spent. Everything else that ended is a
 * failure of the job itself. */
export const unansweredJobFailure = (
  job: WorkerJobState | null,
  jobId: string,
  queue: string,
  excluded: readonly string[],
): WorkerInferenceFailure => {
  const name = `worker job ${jobId} on ${queue}`
  const pending = pendingJobFailure(job, jobId, name)
  if (pending !== null) return pending
  const error = job?.state === 'failed' ? job.error : null
  if (error === 'lease_lost')
    return {
      failure: `${name} lost its executor mid-job (lease_lost); the clip stays pending for the next run`,
      jobId,
      interrupted: true,
    }
  if (error === 'no_eligible_executor' && excluded.length > 0)
    return {
      failure: `${name} had no eligible executor once ${excluded.join(', ')} excluded (no_eligible_executor)`,
      jobId,
    }
  return { failure: `${name} ended without an answer`, jobId }
}
