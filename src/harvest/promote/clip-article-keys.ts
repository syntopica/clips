import { articleDedupKey } from '../newsletter/article-dedup-key.ts'
import { normalizeArticleUrl } from '../newsletter/normalize-article-url.ts'

/** The dedup keys one clip answers to: the address it is known by, and the one
 * it was captured from. They differ after a redirect, and a short link shared a
 * second time must be recognised without fetching it again. */
export const clipArticleKeys = (
  url: string,
  normalizedUrl: string,
): readonly string[] => [
  articleDedupKey(normalizedUrl),
  ...(URL.canParse(url) ? [articleDedupKey(normalizeArticleUrl(url))] : []),
]
