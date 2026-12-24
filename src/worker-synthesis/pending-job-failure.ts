import { nothingToCollect } from '../worker/nothing-to-collect.ts'
import type { WorkerJobState } from '../worker/worker-job-state.ts'
import type { WorkerInferenceFailure } from './worker-inference-failure.ts'

/** The failure of a job that is still collectable by its key, or null when the
 * job has ended.
 *
 * The clip has to stay where a later run finds it. Behind a quota wall the
 * whole ladder is spent, so the run stops too; otherwise only this clip waits,
 * which includes a job that answered after the last poll.
 * `job` is null when the coordinator could not be asked. */
export const pendingJobFailure = (
  job: WorkerJobState | null,
  jobId: string,
  name: string,
): WorkerInferenceFailure | null => {
  if (job !== null && (job.cooling_until ?? null) !== null)
    return {
      failure: `${name} is parked behind a quota wall; a rerun collects it by its key`,
      jobId,
      exhausted: true,
    }
  if (job !== null && nothingToCollect(job)) return null
  return {
    failure: `${name} has not ended (${job?.state ?? 'the coordinator is not answering'}); a rerun collects it by its key`,
    jobId,
    interrupted: true,
  }
}
