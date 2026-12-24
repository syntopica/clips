import { InvalidSyntopicaConfigError } from './invalid-syntopica-config-error.ts'

/** A setting written as prose may name web addresses, but it is handed to a
 * model, so an address in it may not carry a user name or a password. */
export function validateSyntopicaFreeText(value: string): void {
  if (/:\/\/[^\s/?#@]*@/u.test(value))
    throw new InvalidSyntopicaConfigError(
      'an address in this text must not contain credentials',
    )
}
