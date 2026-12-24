import { TRIAGE_ENTRY_PATTERN } from '../promote/triage-entry-pattern.ts'
import { triageBucketHeading } from './triage-bucket-heading.ts'
import { TRIAGE_BUCKET_ORDER } from './triage-bucket-order.ts'
import type { TriageBucket } from './triage-bucket.ts'
import type { TriagedArticle } from './triaged-article.ts'

/** The verdicts a topic file holds, the user's ticks included: the inverse of
 * `buildTopicFile`, less the date each article was first seen, which the file
 * does not carry. */
export const parseTopicFile = (
  markdown: string,
  topic: string,
): TriagedArticle[] => {
  const articles: TriagedArticle[] = []
  let bucket: TriageBucket = 'review'
  for (const line of markdown.split('\n')) {
    if (line.startsWith('## '))
      bucket =
        TRIAGE_BUCKET_ORDER.find((one) =>
          line.startsWith(`## ${triageBucketHeading(one)}`),
        ) ?? 'review'
    const match = TRIAGE_ENTRY_PATTERN.exec(line)
    const [entry = '', title = '', url = ''] = match ?? []
    if (match === null) continue
    articles.push({
      url,
      title,
      firstSeen: '',
      bucket,
      topic,
      reason: line.slice(entry.length).replace(/^\s+-\s+/u, ''),
      ticked: /^\s*-\s+\[x\]/iu.test(line),
    })
  }
  return articles
}
