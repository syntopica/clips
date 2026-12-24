import { keptSelectionPath } from './kept-selection-path.ts'
import { readKeptSelection } from './read-kept-selection.ts'
import type { WorkerInferenceAnswer } from './worker-inference-answer.ts'
import type { WorkerSynthesisPort } from './worker-synthesis-port.ts'
import { writeWithKeptSelection } from './write-with-kept-selection.ts'

/** The port, keeping a selection answer until the writing pass that follows it
 * has ended.
 *
 * The coordinator drops an answer once it is collected. A run whose writing job
 * had not ended asked for the pages again the next time, got other ones, and so
 * never sent the prompt that would have collected that job; after four such
 * runs the selection had no key left and the clip could not be ingested at all.
 * An answer no writing pass follows is not kept: a clip put back in the queue
 * has to be asked about anew. */
export const rememberSelections = (
  port: WorkerSynthesisPort,
  worktree: string,
): WorkerSynthesisPort => {
  let path: string | null = null
  let selection: WorkerInferenceAnswer | null = null
  return {
    excluding: (providers) =>
      rememberSelections(port.excluding(providers), worktree),
    infer: async (step, prompt, schema, options) => {
      const ask = async (): Promise<WorkerInferenceAnswer> =>
        port.infer(step, prompt, schema, options)
      if (step === 'select') {
        path = await keptSelectionPath(worktree, prompt, options.attempt)
        selection = (await readKeptSelection(path)) ?? (await ask())
        return selection
      }
      return path === null || selection === null
        ? ask()
        : writeWithKeptSelection(path, selection, ask)
    },
  }
}
