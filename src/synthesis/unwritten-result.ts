import type { SynthesisResult } from './synthesis-result.ts'
import type { SynthesizerIdentity } from './synthesizer-identity.ts'

/** A synthesis that wrote nothing usable, with its evidence. When the
 * transport's quota is spent the clip is left pending and the run told to stop,
 * because every clip after it would be refused the same way; otherwise the clip
 * goes to needs-claude. */
export const unwrittenResult = (
  reason: string,
  identity: SynthesizerIdentity,
  quotaSpent: boolean,
): SynthesisResult => ({
  pagesTouched: [],
  needsClaude: !quotaSpent,
  skipped: quotaSpent,
  ...(quotaSpent ? { exhausted: true } : {}),
  reason,
  identity,
})
