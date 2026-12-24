import { isOnlyAgyQuotaMessage } from '../../agy/is-only-agy-quota-message.ts'
import type { AgyResponseEnvelope } from './agy-response-envelope.ts'
import type { AgyStructuredEnvelope } from './agy-structured-envelope.ts'
import { isAgyErrorEnvelope } from './is-agy-error-envelope.ts'
import { jsonOfObject } from './json-of-object.ts'

/** Pull the model's answer out of an `agy --output-format json` envelope.
 *
 * agy wraps the run in `{conversation_id, status, response, structured_output,
 * ...}`. **`structured_output` is the schema-constrained answer**; `response`
 * is the model's prose, and when `--json-schema` is in play it contains the
 * answer's JSON repeated inline among that prose, which does not parse. Reading
 * `response` first was a real defect, found on 2026-08-02 when the agy grader
 * returned "no readable verdict" in fourteen seconds: it affects the triage
 * lane the same way, silently degrading every batch to `review`.
 *
 * Returning a string rather than the parsed object keeps this runner
 * interchangeable with the codex one, which hands back a raw final message.
 *
 * An envelope that reports an error returns null too: its `response` is the
 * error sentence, and handed on as an answer it hid a spent quota from the
 * fallback that waits for it. So does one that reports success and answers with
 * only its quota message.
 *
 * Every malformed shape returns null, which `parseTriageVerdicts` turns into an
 * empty verdict map and the caller turns into "review" for the whole batch. A
 * transport that cannot be read must not silently reject articles. */
export const unwrapAgyResponse = (stdout: string): string | null => {
  let envelope: unknown
  try {
    envelope = JSON.parse(stdout)
  } catch {
    return null
  }
  if (typeof envelope !== 'object' || envelope === null) return null
  if (isAgyErrorEnvelope(envelope)) return null
  const structured = jsonOfObject(
    (envelope as AgyStructuredEnvelope).structured_output,
  )
  if (structured !== null) return structured
  // No schema was enforced, or an older agy: fall back to the prose field,
  // which is a bare JSON string only when the model was asked in the prompt.
  const response = (envelope as AgyResponseEnvelope).response
  if (typeof response === 'string')
    return isOnlyAgyQuotaMessage(response) ? null : response
  return jsonOfObject(response)
}
