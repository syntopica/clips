import { drainLimit } from '../capture/drain-limit.ts'
import { isHarvestDate } from '../harvest/is-harvest-date.ts'
import { isClipIdPrefix } from './is-clip-id-prefix.ts'
import type { ValueFlagKey } from './value-flag-key.ts'

/** Throws when a flag's value cannot mean what the flag is for.
 *
 * Rejected while parsing rather than downstream: an unparseable date otherwise
 * reads back as "no triage directory for that day", which is the same message
 * a correct date for a day that was never harvested produces, and an empty
 * clip filter matches every clip. */
export const checkFlagValue = (key: ValueFlagKey, value: string): void => {
  if ((key === 'date' || key === 'since') && !isHarvestDate(value))
    throw new Error(`--${key} must be a real YYYY-MM-DD day: ${value}`)
  if (key === 'limit') drainLimit(value)
  if (key === 'clip' && !isClipIdPrefix(value))
    throw new Error(
      `--clip needs a clip id or at least its first 8 characters: "${value}"`,
    )
}
