import { extractMediumArticle } from './extract-medium-article.ts'
import type { MediumArticle } from './medium-article.ts'
import { MEDIUM_PREVIEW_REASON } from './medium-preview-reason.ts'

/** The article in a fetched page, refusing one that holds only its preview.
 *
 * Medium answers an expired session with a 200 and two paragraphs. Kept as the
 * whole article, that text was ingested and the post counted as captured, so it
 * was never fetched again. */
export const wholeMediumArticle = (html: string): MediumArticle => {
  const article = extractMediumArticle(html)
  if (article.previewOnly) throw new Error(MEDIUM_PREVIEW_REASON)
  return article
}
