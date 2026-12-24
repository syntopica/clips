import { isSyntopicaObject } from './is-syntopica-object.ts'
import { validateSyntopicaText } from './validate-syntopica-text.ts'

/** Refuses a credential or a query string in any address under `value`, naming
 * the setting. `setting` is the dotted path of `value` itself.
 *
 * Every setting is walked, not only the known addresses: one this engine does
 * not know may be a remote of another. */
export function validateSyntopicaUrls(value: unknown, setting = ''): void {
  if (isSyntopicaObject(value)) {
    for (const [key, child] of Object.entries(value))
      validateSyntopicaUrls(child, setting === '' ? key : `${setting}.${key}`)
  } else if (Array.isArray(value)) {
    for (const child of value) validateSyntopicaUrls(child, setting)
  } else if (typeof value === 'string') validateSyntopicaText(value, setting)
}
