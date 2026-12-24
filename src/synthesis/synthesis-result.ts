import type { RunUsage } from '../runs/run-usage.ts'
import type { SynthesizedVerdict } from './synthesized-verdict.ts'
import type { SynthesizerIdentity } from './synthesizer-identity.ts'

/** The model's own verdict plus the transport's identity.
 *
 * `skipped` exists for the interactive synthesizer, where the operator can
 * abandon the clip before any pages are written; codex-style synthesizers
 * always return it false. A skipped clip stays pending and the brain is
 * untouched.
 *
 * `identity` is carried on every result, failures included: the ledger records
 * who wrote a published page, and a routed clip's evidence is worth as much
 * when it names the transport that could not.
 *
 * `usage` and `workerJobIds` are what the transport could report about the
 * run's cost and where it ran; absent when it reports neither. They feed the
 * clip's run history, never the ledger.
 *
 * `exhausted` is a transport out of capacity for the rest of the run - the
 * worker ladder fell to a local model too small for the prompt - and always
 * comes with `skipped`, so the clip stays pending and nothing retries it. `interrupted` comes with
 * `skipped` too: the transport did not finish, which is not a person passing
 * over the clip. */
export type SynthesisResult = SynthesizedVerdict & {
  exhausted?: boolean
  interrupted?: boolean
  identity: SynthesizerIdentity
  usage?: RunUsage | null
  workerJobIds?: string[]
}
