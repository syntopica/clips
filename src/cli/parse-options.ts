import { BOOLEAN_FLAGS } from './boolean-flags.ts'
import { checkFlagValue } from './check-flag-value.ts'
import type { CliOptions } from './cli-options.ts'
import { LIST_FLAGS } from './list-flags.ts'
import { readFlagValue } from './read-flag-value.ts'
import { refuseUnsupportedFlag } from './refuse-unsupported-flag.ts'
import { VALUE_FLAGS } from './value-flags.ts'

/** The flags of one command line, defaults applied, dispatched through the two
 * flag tables so an unknown spelling is the single fall-through case. `allowed`
 * names the flags the command acts on; a known flag outside it is refused with
 * that list rather than parsed and dropped. */
export const parseOptions = (
  rest: string[],
  allowed: readonly string[],
): CliOptions => {
  const options: CliOptions = {
    autoReview: false,
    captureAll: false,
    cited: false,
    clip: null,
    date: null,
    dryRun: false,
    grade: false,
    items: false,
    json: false,
    limit: null,
    manual: false,
    pages: [],
    promote: false,
    since: null,
    source: null,
  }
  for (let index = 0; index < rest.length; index += 1) {
    const option = rest[index] ?? ''
    refuseUnsupportedFlag(option, allowed)
    const booleanKey = BOOLEAN_FLAGS[option]
    if (booleanKey !== undefined) {
      options[booleanKey] = true
      continue
    }
    const listKey = LIST_FLAGS[option]
    if (listKey !== undefined) {
      options[listKey].push(readFlagValue(rest, index, option))
      index += 1
      continue
    }
    const valueKey = VALUE_FLAGS[option]
    if (valueKey === undefined) throw new Error(`unknown option: ${option}`)
    const value = readFlagValue(rest, index, option)
    checkFlagValue(valueKey, value)
    options[valueKey] = value
    index += 1
  }
  return options
}
