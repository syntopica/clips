import type { HarvestedArticle } from './newsletter/harvested-article.ts'
import type { SenderYield } from './newsletter/sender-yield.ts'

/** What one newsletter sweep produced: the deduplicated articles, the two
 * counts the deduplication ratio is computed from, what each sender
 * contributed, and what could not be read: the dates of the messages without a
 * body, and how many links were no address at all. */
export type CollectedDigestLinks = {
  articles: HarvestedArticle[]
  emailCount: number
  linkCount: number
  malformedLinks: number
  missingBodies: string[]
  senders: SenderYield[]
}
