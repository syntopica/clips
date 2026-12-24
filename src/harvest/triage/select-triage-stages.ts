import { configuredRunner } from '../../config/configured-runner.ts'
import { selectTriageRefiner } from './select-triage-refiner.ts'
import { selectTriageRunner } from './select-triage-runner.ts'
import type { TriageStages } from './triage-stages.ts'

/** Both configured transports, or a throw for a name either one does not know.
 * Chosen before the collectors run: the schema accepts names that a selector
 * refuses, and the error used to come after everything was collected. */
export const selectTriageStages = (): TriageStages => ({
  runner: selectTriageRunner(configuredRunner('triage')),
  refiner: selectTriageRefiner(configuredRunner('triageRefiner')),
})
