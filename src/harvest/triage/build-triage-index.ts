import { countBucket } from './count-bucket.ts'
import type { TriageIndexInput } from './triage-index-input.ts'
import { triagedTopics } from './triaged-topics.ts'

/** The README a triage run drops beside its topic files: what was harvested,
 * how much deduplication removed, and where to click next. The link count is
 * passed in rather than derived, because deduplication happens before
 * classification and the ratio is the number worth showing. */
export const buildTriageIndex = ({
  date,
  emailCount,
  linkCount,
  articles,
  carried,
}: TriageIndexInput): string => {
  const harvested = articles.length - carried
  const removed =
    linkCount === 0 ? 0 : Math.round(100 - (100 * harvested) / linkCount)
  const lines = [
    `# Newsletter triage - ${date}`,
    '',
    `${String(harvested)} unique articles from ${String(emailCount)} digest emails ` +
      `(${String(linkCount)} article links extracted, ${String(removed)}% removed by deduplication).`,
    '',
    ...(carried === 0
      ? []
      : [
          `${String(carried)} more were already on the list of an earlier run.`,
          '',
        ]),
    '| Bucket | Count |',
    '| --- | --- |',
    `| Ingest | ${String(countBucket(articles, 'ingest'))} |`,
    `| Review | ${String(countBucket(articles, 'review'))} |`,
    `| Rejected | ${String(countBucket(articles, 'rejected'))} |`,
    '',
    '| Topic | Articles |',
    '| --- | --- |',
  ]
  for (const topic of triagedTopics(articles)) {
    const total = articles.filter((article) => article.topic === topic).length
    if (total > 0) lines.push(`| [${topic}](${topic}.md) | ${String(total)} |`)
  }
  lines.push(
    '',
    'Tick boxes in the Review sections, then run `clips harvest --promote`.',
    'Rejected entries are recorded, not deleted, so a wrong call is recoverable.',
    '',
  )
  return lines.join('\n')
}
