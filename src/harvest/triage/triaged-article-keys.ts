import { articleKey } from '../newsletter/article-key.ts'
import { earlierTriagedArticles } from './earlier-triaged-articles.ts'
import { UNCLASSIFIED_VERDICT } from './unclassified-verdict.ts'

/** The key of every article the runs before `before` gave a verdict on. One the
 * classifier never answered for does not count, so it is offered again. */
export const triagedArticleKeys = (
  brainRepository: string,
  before: string,
): Set<string> =>
  new Set(
    earlierTriagedArticles(brainRepository, before)
      .filter((article) => article.reason !== UNCLASSIFIED_VERDICT.reason)
      .map((article) => articleKey(article.url)),
  )
