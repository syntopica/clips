import { parseTriageVerdicts } from './parse-triage-verdicts.ts'
import type { TriageBatch } from './triage-batch.ts'
import type { TriageRunner } from './triage-runner.ts'
import type { TriageVerdict } from './triage-verdict.ts'

/** Run one batch and keep only the verdicts for the articles it carried.
 *
 * Any other id is the shape a hallucinated, injected or renumbered verdict
 * takes, and applying it would overwrite an article this batch never showed the
 * model. The count is printed because the articles it was meant for are left
 * without a verdict. */
export const batchVerdicts = async (
  runner: TriageRunner,
  batch: TriageBatch,
): Promise<[number, TriageVerdict][]> => {
  const answered = [...parseTriageVerdicts(await runner.run(batch.text))]
  const kept = answered.filter(([id]) => batch.ids.has(id))
  const ignored = answered.length - kept.length
  if (ignored > 0)
    process.stderr.write(
      `ignored ${String(ignored)} triage verdicts for articles outside their batch\n`,
    )
  return kept
}
