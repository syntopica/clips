import { pageSources } from '../audit/page-sources.ts'
import { CLAIM_REF_PATTERN } from '../citations/claim-ref-pattern.ts'
import { diffFileSection } from './diff-file-section.ts'

/** Which source each marker on a page's added lines names, one per line, or
 * the empty string when the diff adds none there.
 *
 * A marker is a position in a list the hunk rarely shows, so a reviewer given
 * the diff alone cannot check one: the drafts since 2026-11-24 added 176 markers
 * and one failed to resolve, while verdicts rejected drafts over markers whose
 * entry sat outside the hunk. `OWN` is not positional and names nothing to list. */
export const citedSourcesNote = (
  diff: string,
  path: string,
  page: string,
): string => {
  const sources = pageSources(page)
  if (sources.length === 0) return ''
  const added = (diffFileSection(diff, path) ?? '')
    .split('\n')
    .filter((line) => line.startsWith('+') && !line.startsWith('+++ '))
    .join('\n')
  const markers = new Set(
    [...added.matchAll(CLAIM_REF_PATTERN)].map(([, ref]) => ref),
  )
  return [...markers]
    .filter((marker) => marker !== 'OWN')
    .map((marker) => {
      const entry = sources[Number(marker?.slice(1)) - 1] ?? '(no such entry)'
      return `${path} ${String(marker)} = ${entry}\n`
    })
    .join('')
}
