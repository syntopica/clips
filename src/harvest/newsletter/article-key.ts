import { articleDedupKey } from './article-dedup-key.ts'
import { normalizeArticleUrl } from './normalize-article-url.ts'

/** The key two addresses of one article share, whatever tracking parameters or
 * spelling each arrived with. An address nothing can parse is its own key: a
 * hand-edited triage line must cost itself, not the run. */
export const articleKey = (url: string): string =>
  URL.canParse(url) ? articleDedupKey(normalizeArticleUrl(url)) : url
