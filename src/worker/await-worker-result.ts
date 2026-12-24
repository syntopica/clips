import { setTimeout as sleep } from 'node:timers/promises'
import { readWorkerJobState } from './read-worker-job-state.ts'
import { reportUnansweredWorkerJob } from './report-unanswered-worker-job.ts'
import { takeWorkerResult } from './take-worker-result.ts'
import { unfinishedJobReason } from './unfinished-job-reason.ts'
import type { WorkerResult } from './worker-result.ts'
import type { WorkerTiming } from './worker-timing.ts'

/** Wait for a job's output row, acknowledge it, and return it whole.
 *
 * Returns null when the job ends without output (failed, expired) or is still
 * pending at `waitMs`. Null is what every transport reports for work it could
 * not collect, so the reason goes to stderr here; a job still pending is not
 * lost, because the next run submits the same content under the same key and
 * collects it.
 *
 * `split_requested` is declined: every job this engine submits is a single
 * prompt, and the coordinator parks a declined job until an idle period long
 * enough for it. Every result is acknowledged once read, so the coordinator
 * can drop the payload rather than hold it to the unacked deadline.
 *
 * A task parked behind its runner's quota wall returns null at once: waiting
 * out a cooldown per job would stall a run for hours, and the job stays queued
 * for a later run to collect by its key.
 *
 * A poll the coordinator does not answer is repeated at the next one: a restart
 * takes seconds, and the job outlives it.
 *
 * The row rather than its text, because synthesis has to know which model
 * answered - `executor` - to record the page's author. */
export const awaitWorkerResult = async (
  jobId: string,
  { pollMs, waitMs }: WorkerTiming,
): Promise<WorkerResult | null> => {
  const deadline = Date.now() + waitMs
  for (;;) {
    const job = await readWorkerJobState(jobId)
    const settled = await takeWorkerResult(jobId, job)
    if (settled !== undefined) return settled
    const reason = unfinishedJobReason(job, Date.now() >= deadline)
    if (reason !== null) {
      reportUnansweredWorkerJob(jobId, reason)
      return null
    }
    await sleep(pollMs)
  }
}
