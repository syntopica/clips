import type { Clip } from '../clips/clip.ts'
import type { DraftCorrection } from '../synthesis/draft-correction.ts'
import type { Synthesizer } from '../synthesis/synthesizer.ts'
import type { Repositories } from './repositories.ts'

/** What synthesizeAndValidate needs to run the synthesizer in a worktree and
 * validate what it left there: which repositories to route rejections into,
 * which clip and worktree this run covers, which synthesizer to call, the
 * guidance carried forward from a prior rejection, and the refused draft when
 * the run is to correct one. */
export type SynthesizeAndValidateInput = {
  repositories: Repositories
  clip: Clip
  worktree: string
  synthesizer: Synthesizer
  guidance: string
  correction?: DraftCorrection
}
