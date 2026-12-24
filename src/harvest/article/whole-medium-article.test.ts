import { describe, expect, it } from 'vitest'
import { isMediumPreview } from './is-medium-preview.ts'
import { MEDIUM_ARTICLE_FIXTURE } from './medium-article-fixture.ts'
import { wholeMediumArticle } from './whole-medium-article.ts'

const PREVIEW = MEDIUM_ARTICLE_FIXTURE.replace(
  '"isLockedPreviewOnly":false',
  '"isLockedPreviewOnly":true',
)

describe('wholeMediumArticle', () => {
  it('refuses a locked page that holds only its preview', () => {
    expect(() => wholeMediumArticle(PREVIEW)).toThrow(/member preview/)
    expect(isMediumPreview(PREVIEW)).toBe(true)
  })

  it('accepts a locked page with the full body', () => {
    const article = wholeMediumArticle(MEDIUM_ARTICLE_FIXTURE)
    expect(article.isLocked).toBe(true)
    expect(isMediumPreview(MEDIUM_ARTICLE_FIXTURE)).toBe(false)
  })

  it('does not claim a page that is no article at all', () => {
    expect(isMediumPreview('<html><body>a tag page</body></html>')).toBe(false)
  })
})
