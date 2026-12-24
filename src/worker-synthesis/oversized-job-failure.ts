import type { WorkerInferenceFailure } from './worker-inference-failure.ts'

/** The failure of a job the coordinator would refuse for its size, with both
 * numbers, or null when it may be sent. It is about this clip alone, so the run
 * goes on with the next one. */
export const oversizedJobFailure = (
  job: Record<string, unknown>,
  queue: string,
  limit: number,
): WorkerInferenceFailure | null => {
  const bytes = Buffer.byteLength(JSON.stringify(job), 'utf8')
  return bytes > limit
    ? {
        failure: `${queue}: the job is ${String(bytes)} bytes, over the worker's ${String(limit)}-byte max_payload_bytes`,
      }
    : null
}
