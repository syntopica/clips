import type { TriageRunner } from './triage-runner.ts'

/** The transports of one harvest: the bulk pass, and the second pass over what
 * it left in review, null where the instance configured none. */
export type TriageStages = {
  runner: TriageRunner
  refiner: TriageRunner | null
}
