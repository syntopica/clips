import { beginReadObservation } from '../reads/begin-read-observation.ts'
import { finishReadObservation } from '../reads/finish-read-observation.ts'
import { clipRunOf } from '../runs/clip-run-of.ts'
import { recordClipRun } from '../runs/record-clip-run.ts'
import type { ObservedSynthesis } from './observed-synthesis.ts'
import { runSynthesizer } from './run-synthesizer.ts'
import type { SynthesizeAndValidateInput } from './synthesize-and-validate-input.ts'

/** Runs the synthesizer, notes which pages it opened, and adds the run to the
 * clip's history.
 *
 * The read observation brackets the synthesizer alone, and it has to: every
 * step after this one reads the whole worktree itself - validation walks each
 * page for its wikilinks, the map generator reads every `summary:` - so a
 * snapshot taken any later would report the CLI's own reads as the model's. */
export const observeSynthesis = async (
  input: SynthesizeAndValidateInput,
): Promise<ObservedSynthesis> => {
  const observation = await beginReadObservation(input.worktree)
  const startedAt = new Date()
  const synthesis = await runSynthesizer(input)
  const finishedAt = new Date()
  const pagesRead = await finishReadObservation(input.worktree, observation)
  await recordClipRun(
    input.repositories.brain,
    input.clip.metadata.clip_id,
    clipRunOf(synthesis, startedAt, finishedAt),
  )
  return { synthesis, pagesRead }
}
