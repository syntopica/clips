import { InvalidSyntopicaConfigError } from './invalid-syntopica-config-error.ts'
import { validateSyntopicaFreeText } from './validate-syntopica-free-text.ts'
import { validateSyntopicaRemote } from './validate-syntopica-remote.ts'

/** Checks the text of one setting, named by its dotted path or the empty
 * string, as an address or, for the settings that hold prose, as text that may
 * mention one. The refusal names the setting. */
export function validateSyntopicaText(value: string, setting: string): void {
  const prose = ['capture.screeningScope', 'newsletter.triageProfile']
  try {
    if (prose.includes(setting)) validateSyntopicaFreeText(value)
    else validateSyntopicaRemote(value)
  } catch (error) {
    if (setting === '' || !(error instanceof InvalidSyntopicaConfigError))
      throw error
    throw new InvalidSyntopicaConfigError(`${setting}: ${error.message}`)
  }
}
