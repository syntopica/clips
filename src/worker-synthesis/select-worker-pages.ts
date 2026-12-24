import type { DraftCorrection } from '../synthesis/draft-correction.ts'
import { runWorkerSelection } from './run-worker-selection.ts'
import { shownPagesOutcome } from './shown-pages-outcome.ts'
import type { WorkerSelectionInput } from './worker-selection-input.ts'
import type { WorkerSelectionOutcome } from './worker-selection-outcome.ts'
import type { WorkerSynthesisPort } from './worker-synthesis-port.ts'

/** The pages the writing pass is shown: the refused draft's own when it is
 * corrected, otherwise the ones the selection pass chooses. */
export const selectWorkerPages = async (
  port: WorkerSynthesisPort,
  input: WorkerSelectionInput,
  correction: DraftCorrection | undefined,
): Promise<WorkerSelectionOutcome> =>
  correction === undefined
    ? runWorkerSelection(port, input)
    : shownPagesOutcome(input.worktree, correction.pages, input.directories)
