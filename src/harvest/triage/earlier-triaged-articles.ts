import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { isHarvestDate } from '../is-harvest-date.ts'
import { readTriagedArticles } from './read-triaged-articles.ts'
import { triageRootPath } from './triage-root-path.ts'
import type { TriagedArticle } from './triaged-article.ts'

/** Every article the runs dated before `before` listed. */
export const earlierTriagedArticles = (
  brainRepository: string,
  before: string,
): TriagedArticle[] => {
  const root = triageRootPath(brainRepository)
  if (!existsSync(root)) return []
  return readdirSync(root)
    .filter((entry) => isHarvestDate(entry) && entry < before)
    .flatMap((entry) => readTriagedArticles(join(root, entry)))
}
