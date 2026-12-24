import type { DraftCorrection } from '../synthesis/draft-correction.ts'
import { readShownPages } from './read-shown-pages.ts'
import { runWorkerSelection } from './run-worker-selection.ts'
import type { WorkerSelectionInput } from './worker-selection-input.ts'
import type { WorkerSelectionOutcome } from './worker-selection-outcome.ts'
import type { WorkerSynthesisPort } from './worker-synthesis-port.ts'

/** The pages the writing pass is shown: the refused draft's own when it is
 * corrected, otherwise the ones the selection pass chooses. */
export const selectWorkerPages = async (
  port: WorkerSynthesisPort,
  { clipText, worktree, directories }: WorkerSelectionInput,
  correction: DraftCorrection | undefined,
): Promise<WorkerSelectionOutcome> =>
  correction === undefined
    ? runWorkerSelection(port, clipText, worktree, directories)
    : { shown: await readShownPages(worktree, correction.pages, directories) }
