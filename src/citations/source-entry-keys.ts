import { listEntryTexts } from '../audit/list-entry-texts.ts'
import { namesSource } from '../grade/names-source.ts'
import { sourceEntryValues } from '../grade/source-entry-values.ts'
import { sourceEntryGroups } from './source-entry-groups.ts'

/** What identifies each entry of a `sources:` list: the url or file it names,
 * and for a line of free text the whole of it. Two such lines often open with
 * the same word, and by that word alone the second was taken for the first. */
export const sourceEntryKeys = (lines: readonly string[]): string[] =>
  sourceEntryGroups(lines).flatMap((group) => {
    const [value] = sourceEntryValues(group)
    return value === undefined || namesSource(value)
      ? sourceEntryValues(group)
      : listEntryTexts(group)
  })
