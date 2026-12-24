import { daysBefore } from '../days-before.ts'
import { articleKey } from '../newsletter/article-key.ts'
import type { HarvestedArticle } from '../newsletter/harvested-article.ts'
import { earlierTriagedArticles } from './earlier-triaged-articles.ts'
import type { TriagedArticle } from './triaged-article.ts'
import { UNANSWERED_DAYS } from './unanswered-days.ts'
import { UNCLASSIFIED_VERDICT } from './unclassified-verdict.ts'

/** Whether a run left a newsletter article without a verdict, so its mail has to
 * be read again. The article is offered again only while its mail is in the
 * window. The reading list is read whole each time and never needs it. */
export const awaitsClassification = (
  brainRepository: string,
  date: string,
  harvested: readonly HarvestedArticle[],
  triaged: readonly TriagedArticle[],
): boolean => {
  const newsletter = new Set(
    harvested
      .filter((article) => article.sender !== 'medium-list')
      .map((article) => article.url),
  )
  const unanswered = triaged.filter(
    (article) =>
      article.reason === UNCLASSIFIED_VERDICT.reason &&
      newsletter.has(article.url),
  )
  if (unanswered.length === 0) return false
  const givenUp = new Set(
    earlierTriagedArticles(
      brainRepository,
      daysBefore(date, UNANSWERED_DAYS - 1),
    )
      .filter((article) => article.reason === UNCLASSIFIED_VERDICT.reason)
      .map((article) => articleKey(article.url)),
  )
  return unanswered.some((article) => !givenUp.has(articleKey(article.url)))
}
