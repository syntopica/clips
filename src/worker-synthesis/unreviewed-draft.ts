import type { SynthesizerIdentity } from '../synthesis/synthesizer-identity.ts'
import type { UnreviewedDraftPage } from './unreviewed-draft-page.ts'

/** A draft nobody has reviewed yet, and who wrote it: a review that takes it
 * up later has to be kept away from the same author. */
export type UnreviewedDraft = {
  identity: SynthesizerIdentity
  pages: UnreviewedDraftPage[]
}
