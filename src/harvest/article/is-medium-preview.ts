import { extractMediumArticle } from './extract-medium-article.ts'

/** Whether a Medium page holds only a member-only article's introduction. A
 * page with no article in it - a profile, a tag - is not a preview of one. */
export const isMediumPreview = (html: string): boolean => {
  try {
    return extractMediumArticle(html).previewOnly
  } catch {
    return false
  }
}
