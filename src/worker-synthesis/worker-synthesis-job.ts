import type { WorkerJobInput } from '../worker/worker-job-input.ts'
import type { WorkerSynthesisDigestInput } from './worker-synthesis-digest-input.ts'
import { workerSynthesisDigest } from './worker-synthesis-digest.ts'
import { workerSynthesisRequirements } from './worker-synthesis-requirements.ts'

/** The body of one synthesis inference job. */
export const workerSynthesisJob = (
  queue: string,
  input: WorkerSynthesisDigestInput,
  schema: Record<string, unknown>,
): Record<string, unknown> & WorkerJobInput => ({
  contract: 1,
  kind: 'inference',
  queue,
  idempotency_key: `synthesis-${input.step}:${workerSynthesisDigest(input)}`,
  priority: 45,
  privacy: 'personal',
  max_attempts: 2,
  requirements: workerSynthesisRequirements(input.model, input.excluded),
  input: { messages: [{ role: 'user', content: input.prompt }], schema },
})
