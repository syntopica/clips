import { frontmatterListLines } from '../audit/frontmatter-list-lines.ts'
import { appendListEntries } from './append-list-entries.ts'
import { appendOnlySources } from './append-only-sources.ts'
import { citesNewSource } from './cites-new-source.ts'
import { pageClaimRefs } from './page-claim-refs.ts'
import { sourceEntryKeys } from './source-entry-keys.ts'
import { sourcesBlockRange } from './sources-block-range.ts'

/** A rewritten page with its `sources:` list put back to append-only form: the
 * committed entries verbatim and in order, then whatever the rewrite added.
 *
 * Measured 2026-10-05: two of the first three clips the worker ladder wrote on
 * free OpenRouter models were refused because the model reordered the list
 * while copying the page back, although the prose it returned still cited the
 * committed positions and the new clip as `[SNEW]`. Restoring the order is what
 * makes those markers true again, so it is a repair rather than a guess; a
 * rewrite that also renumbered its prose is still caught by the grade.
 *
 * A page with no markers may be reordered, since no position is pointed at, but
 * not shortened: the committed entries are the only record of where its older
 * claims came from, and a model asked for the frontmatter often lists just the
 * new clip. A list that only appended comes back unchanged. */
export const restoreAppendOnlySources = (
  committed: string,
  proposed: string,
): string => {
  const kept = sourceEntryKeys(frontmatterListLines(committed, 'sources'))
  const returned = sourceEntryKeys(frontmatterListLines(proposed, 'sources'))
  if (appendOnlySources(kept, returned)) return proposed
  const marked = pageClaimRefs(proposed).length > 0 || citesNewSource(proposed)
  if (!marked && kept.every((source) => returned.includes(source)))
    return proposed
  const lines = proposed.split('\n')
  const range = sourcesBlockRange(lines)
  if (range === null) return proposed
  return [
    ...lines.slice(0, range.start - 1),
    // Whatever list stood on the key's own line, `sources: []` included, cannot
    // be followed by entries.
    'sources:',
    ...appendListEntries(
      frontmatterListLines(committed, 'sources'),
      frontmatterListLines(proposed, 'sources'),
      sourceEntryKeys,
    ),
    ...lines.slice(range.end),
  ].join('\n')
}
