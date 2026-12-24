import { createHash } from 'node:crypto'
import type { WorkerSynthesisDigestInput } from './worker-synthesis-digest-input.ts'

/** The hex digest that keys a synthesis job: the model, the step and the
 * prompt, plus the excluded providers and the attempt when there are any. A job
 * with neither keeps the key it always had, so a rerun still collects what an
 * earlier run left queued; one with an exclusion cannot collide with the same
 * prompt without it, which the worker would refuse as a different body under
 * one key.
 *
 * The attempt is there because content has four keys and a refused clip used
 * one per run: its selection prompt is the same until the index changes, so the
 * fifth run found none left, one short of the rejection limit. */
export const workerSynthesisDigest = ({
  model,
  step,
  prompt,
  excluded,
  attempt,
}: WorkerSynthesisDigestInput): string => {
  const parts = [model, step, prompt]
  if (excluded.length > 0) parts.push(`exclude:${excluded.join(',')}`)
  if (attempt !== '') parts.push(`attempt:${attempt}`)
  return createHash('sha256').update(parts.join('\n')).digest('hex')
}
