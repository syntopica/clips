import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { isAgyQuotaExhausted } from '../agy/is-agy-quota-exhausted.ts'
import { agyFailureTail } from '../grade/agy-failure-tail.ts'
import { isCommandOutput } from '../grade/is-command-output.ts'
import { runCommand } from '../harvest/run-command.ts'
import { unwrapAgyResponse } from '../harvest/triage/unwrap-agy-response.ts'
import { AGY_REVIEW_SCHEMA } from './agy-review-schema.ts'
import { readAgyVerdict } from './read-agy-verdict.ts'
import type { ReviewOutcome } from './review-outcome.ts'

/** One agy review run, and what it decided.
 *
 * A spent quota is no verdict on the diff: read as one, every clip left in the
 * batch was parked for a person although nobody had looked at it. Any other
 * failure escalates with what agy printed. */
export const runAgyReview = async (
  model: string,
  prompt: string,
): Promise<ReviewOutcome> => {
  const scratch = await mkdtemp(join(tmpdir(), 'clips-review-agy-'))
  const schemaPath = join(scratch, 'review-schema.json')
  await writeFile(schemaPath, JSON.stringify(AGY_REVIEW_SCHEMA))
  const args = ['-p', prompt, '--model', model, '--json-schema', schemaPath]
  const fixed = '--output-format json --print-timeout 20m --sandbox --mode plan'
  const result = await runCommand('agy', [...args, ...fixed.split(' ')], {
    encoding: 'utf8',
    maxBuffer: 8 * 1024 * 1024,
    timeout: 25 * 60 * 1000,
    killSignal: 'SIGKILL',
  }).catch((error: unknown) => error)
  const answer = isCommandOutput(result)
    ? unwrapAgyResponse(result.stdout)
    : null
  if (answer !== null && answer.trim() !== '') return readAgyVerdict(answer)
  const tail = agyFailureTail(result)
  return isAgyQuotaExhausted(tail)
    ? { verdict: 'exhausted', reason: `review: ${tail}` }
    : { verdict: 'claude', reason: `agy returned no verdict: ${tail}` }
}
