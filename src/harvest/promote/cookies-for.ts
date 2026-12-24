import { isBodyArticleUrl } from './is-body-article-url.ts'
import { mediumCookieJar } from './medium-cookie-jar.ts'
import type { TickedArticle } from './ticked-article.ts'

/** The cookies a batch is fetched with, none when every article is an email.
 * Those are never fetched, and reading the jar fails while the keychain is
 * locked, which stopped a batch that did not need it. */
export const cookiesFor = (
  articles: readonly TickedArticle[],
): Map<string, string> =>
  articles.every((article) => isBodyArticleUrl(article.url))
    ? new Map<string, string>()
    : mediumCookieJar()
