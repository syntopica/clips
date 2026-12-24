import type { WorkerJobState } from './worker-job-state.ts'

/** Why a job that has not ended is not waited for any longer, or null when it
 * still is. `job` is null when the coordinator did not answer the last poll. */
export const unfinishedJobReason = (
  job: WorkerJobState | null,
  expired: boolean,
): string | null => {
  if ((job?.cooling_until ?? null) !== null)
    return 'parked behind a quota wall; a rerun collects it'
  if (!expired) return null
  const last =
    job === null ? 'the coordinator was not answering' : `still ${job.state}`
  return `${last} when the wait ran out; a rerun collects it`
}
