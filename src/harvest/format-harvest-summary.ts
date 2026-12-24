import type { CollectedDigestLinks } from './collected-digest-links.ts'
import { formatSilentSenders } from './format-silent-senders.ts'
import type { HarvestedRun } from './harvested-run.ts'

/** What a harvest run prints. The deduplication ratio is the headline: it is
 * the number that says whether the expensive stages will see a small enough
 * set to be worth running at all. */
export const formatHarvestSummary = (
  date: string,
  collected: Pick<HarvestedRun, keyof CollectedDigestLinks | 'alreadyTriaged'>,
): string => {
  const { articles, emailCount, linkCount, senders } = collected
  const { alreadyTriaged, malformedLinks, missingBodies } = collected
  const removed =
    linkCount === 0 ? 0 : Math.round(100 - (100 * articles.length) / linkCount)
  return (
    [
      `harvest ${date}`,
      `  emails scanned   ${String(emailCount)}`,
      `  article links    ${String(linkCount)}`,
      `  unique articles  ${String(articles.length)} (${String(removed)}% removed by deduplication)`,
      ...(alreadyTriaged === 0
        ? []
        : [`  already listed   ${String(alreadyTriaged)} left out`]),
      ...(missingBodies.length === 0
        ? []
        : [
            `  without a body   ${String(missingBodies.length)} emails, read again next time`,
          ]),
      ...(malformedLinks === 0
        ? []
        : [`  broken links     ${String(malformedLinks)} skipped`]),
      '',
    ].join('\n') + formatSilentSenders(senders)
  )
}
