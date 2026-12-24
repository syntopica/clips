import { articleKey } from '../newsletter/article-key.ts'
import type { TriagedArticle } from './triaged-article.ts'
import { UNCLASSIFIED_VERDICT } from './unclassified-verdict.ts'

/** The list a second run on one date leaves: its own articles, then what only
 * the earlier run had.
 *
 * An article in both takes the new verdict, unless the classifier returned
 * none, and keeps its tick and the address it was first listed under. */
export const mergeTriagedArticles = (
  earlier: readonly TriagedArticle[],
  harvested: readonly TriagedArticle[],
): TriagedArticle[] => {
  const known = new Map(
    earlier.map((article) => [articleKey(article.url), article]),
  )
  const updated = harvested.map((article) => {
    const before = known.get(articleKey(article.url))
    if (before === undefined) return article
    known.delete(articleKey(article.url))
    return article.reason === UNCLASSIFIED_VERDICT.reason
      ? { ...before, firstSeen: article.firstSeen }
      : { ...article, url: before.url, ticked: before.ticked ?? false }
  })
  return [...updated, ...known.values()]
}
