import type { SubmittedWorkerJob } from './submitted-worker-job.ts'
import type { WorkerJobInput } from './worker-job-input.ts'
import type { WorkerJobState } from './worker-job-state.ts'
import { workerRequest } from './worker-request.ts'
import { WorkerRetriesExhaustedError } from './worker-retries-exhausted-error.ts'
import { WORKER_RETRY_SUFFIXES } from './worker-retry-suffixes.ts'
import { WORKER_TERMINAL_STATES } from './worker-terminal-states.ts'

/** Submit a job and return the id of a live one for this content.
 *
 * The idempotency key is derived from the content, so a rerun re-finds a job a
 * previous run left queued or finished instead of paying for it twice. A key
 * whose job already ended with nothing to collect - acknowledged, failed or
 * expired - is walked past with a retry suffix, the same walk atrium's worker
 * lane settled on after a consumed key blocked it on 2026-09-29. */
export const submitWorkerJob = async (
  job: Record<string, unknown> & WorkerJobInput,
): Promise<string> => {
  for (const suffix of WORKER_RETRY_SUFFIXES) {
    const posted = (await workerRequest('POST', '/v1/jobs', {
      ...job,
      idempotency_key: job.idempotency_key + suffix,
    })) as SubmittedWorkerJob
    const state = (await workerRequest(
      'GET',
      `/v1/jobs/${encodeURIComponent(posted.id)}`,
    )) as WorkerJobState
    if (state.result === null && WORKER_TERMINAL_STATES.has(state.state))
      continue
    return posted.id
  }
  throw new WorkerRetriesExhaustedError()
}
