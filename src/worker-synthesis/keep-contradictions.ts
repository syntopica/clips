import { blockListLines } from '../audit/block-list-lines.ts'
import { appendListEntries } from '../citations/append-list-entries.ts'
import { contradictionValues } from './contradiction-values.ts'

/** The `contradictions:` lines of a returned frontmatter with every committed
 * entry in place. The prompt asks a model to append to the field, and an answer
 * that names only its own clip's contradiction would erase the ones the page
 * had recorded, which no later check would notice. */
export const keepContradictions = (
  committed: readonly string[],
  returned: readonly string[],
): string[] => {
  const [recorded = [], added = []] = [committed, returned].map(
    ([key = '', ...rest]) => blockListLines(key, rest),
  )
  return recorded.length === 0
    ? [...returned]
    : [
        'contradictions:',
        ...appendListEntries(recorded, added, contradictionValues),
      ]
}
