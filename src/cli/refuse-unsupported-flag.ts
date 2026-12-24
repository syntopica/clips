import { BOOLEAN_FLAGS } from './boolean-flags.ts'
import { LIST_FLAGS } from './list-flags.ts'
import { VALUE_FLAGS } from './value-flags.ts'

/** Throws when `option` is a flag of another command. A spelling no command
 * knows is left to the parser, which reports it as unknown. */
export const refuseUnsupportedFlag = (
  option: string,
  allowed: readonly string[],
): void => {
  const known =
    option in BOOLEAN_FLAGS || option in LIST_FLAGS || option in VALUE_FLAGS
  if (!known || allowed.includes(option)) return
  const takes = allowed.length === 0 ? 'none' : allowed.join(', ')
  throw new Error(
    `${option} is not an option of this command, which takes ${takes}`,
  )
}
