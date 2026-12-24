import { jsonStringValues } from './json-string-values.ts'

/** The words of an evidence file. A JSON one, which is how a scraped thread is
 * stored, gives its text values: read raw, its escaped quotes and line breaks
 * made true quotations look invented. One that does not parse is read as it
 * stands. */
export const evidenceText = (path: string, raw: string): string => {
  if (!path.endsWith('.json')) return raw
  try {
    return jsonStringValues(JSON.parse(raw)).join('\n')
  } catch {
    return raw
  }
}
