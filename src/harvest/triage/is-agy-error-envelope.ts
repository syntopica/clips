import type { AgyStatusEnvelope } from './agy-status-envelope.ts'

/** Whether an agy envelope reports a run that failed. agy can say so in
 * `status` and still exit 0, with its error sentence in the field an answer
 * would be in. */
export const isAgyErrorEnvelope = (envelope: object): boolean => {
  const { status } = envelope as AgyStatusEnvelope
  return typeof status === 'string' && /^(?:error|fail)/i.test(status)
}
