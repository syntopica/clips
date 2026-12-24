import { acknowledgeWorkerResult } from './acknowledge-worker-result.ts'
import { reportUnansweredWorkerJob } from './report-unanswered-worker-job.ts'
import type { WorkerJobState } from './worker-job-state.ts'
import type { WorkerResult } from './worker-result.ts'

/** Acknowledge the row a job carries and say what it settles: the output row,
 * null for a job that ended without one, undefined when there is still nothing
 * to collect. */
export const takeWorkerResult = async (
  jobId: string,
  job: WorkerJobState | null,
): Promise<WorkerResult | null | undefined> => {
  const result = job?.result ?? null
  if (job === null || result === null) return undefined
  const decline = result.control === 'split_requested'
  await acknowledgeWorkerResult(jobId, result.result_id, decline)
  if (result.control === null) return result
  if (decline) return undefined
  reportUnansweredWorkerJob(jobId, job.error ?? result.control)
  return null
}
