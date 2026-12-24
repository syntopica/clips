import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isHarvestDate } from '../is-harvest-date.ts'
import { articleKey } from '../newsletter/article-key.ts'
import { readTriagedArticles } from './read-triaged-articles.ts'
import { triageRootPath } from './triage-root-path.ts'
import { UNCLASSIFIED_VERDICT } from './unclassified-verdict.ts'

/** The key of every article the runs before `before` gave a verdict on. One the
 * classifier never answered for does not count, so it is offered again. */
export const triagedArticleKeys = (
  brainRepository: string,
  before: string,
): Set<string> => {
  const root = triageRootPath(brainRepository)
  if (!existsSync(root)) return new Set()
  return new Set(
    readdirSync(root)
      .filter((entry) => isHarvestDate(entry) && entry < before)
      .flatMap((entry) => readTriagedArticles(join(root, entry)))
      .filter((article) => article.reason !== UNCLASSIFIED_VERDICT.reason)
      .map((article) => articleKey(article.url)),
  )
}
