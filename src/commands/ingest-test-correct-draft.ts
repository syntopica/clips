import type { SynthesisInput } from '../synthesis/synthesis-input.ts'
import type { CorrectionOptions } from './ingest-test-correction-options.ts'
import type { CorrectionRun } from './ingest-test-correction-run.ts'
import { fixture } from './ingest-test-fixture.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import { PAGE_BODY } from './ingest-test-page-body.ts'
import { SCRIPTED_IDENTITY } from './ingest-test-scripted-identity.ts'
import { writingSynthesizer } from './ingest-test-writing-synthesizer.ts'

/** Ingests the fixture clip with a reviewer that refuses the first draft for
 * `reason 1` and gives the second one `secondVerdict`. */
export const correctDraft = async (
  given: CorrectionOptions,
): Promise<CorrectionRun> => {
  const paths = fixture()
  const inputs: SynthesisInput[] = []
  const diffs: string[] = []
  const identity = { ...SCRIPTED_IDENTITY, model: 'worker:claude/x' }
  const exit = await ingestInInstance(paths, options, {
    synthesizer: {
      synthesize: async (input) => {
        inputs.push(input)
        const second = inputs.length > 1
        const body = second ? (given.body ?? PAGE_BODY) : PAGE_BODY
        const written = await writingSynthesizer(body).synthesize(input)
        return { ...written, identity, ...(second ? given.result : {}) }
      },
    },
    grader: null,
    reviewer: {
      automatic: given.automatic ?? true,
      review: async ({ fullDiff }) => {
        diffs.push(await fullDiff())
        return {
          verdict:
            diffs.length === 1 ? 'skip' : (given.secondVerdict ?? 'apply'),
          reason: `reason ${String(diffs.length)}`,
        }
      },
    },
  })
  return { paths, exit, inputs, diffs }
}
