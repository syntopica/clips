import { describe, expect, it } from 'vitest'
import { parseBodyArticleUrl } from '../promote/parse-body-article-url.ts'
import { bodyArticleUrl } from './body-article-url.ts'
import { bodySubjectSlug } from './body-subject-slug.ts'
import { normalizeArticleUrl } from './normalize-article-url.ts'

/** The day every message here was sent. */
const SENT = '2026-08-06'

describe('bodyArticleUrl', () => {
  it('names a subject without Latin letters or digits by a hash', () => {
    const first = bodyArticleUrl('a@digest.example', '週刊ニュース', SENT)
    const second = bodyArticleUrl('a@digest.example', '新しい研究', SENT)

    expect(first).not.toBe(second)
    expect(parseBodyArticleUrl(first)).toEqual({
      sender: 'a@digest.example',
      slug: bodySubjectSlug('週刊ニュース'),
      text: null,
      date: SENT,
    })
  })

  it('puts the sender domain in the host and the local part in the path', () => {
    expect(
      bodyArticleUrl('author@digest.example', 'The Missing Piece', SENT),
    ).toBe('vexa://digest.example/author/the-missing-piece/2026-08-06')
  })

  it('slugs away the emoji and punctuation subjects arrive with', () => {
    expect(
      bodyArticleUrl(
        'googleaistudio-noreply@google.com',
        '🚀 Introducing Gemini 3.6 Flash and 3.5 Flash-Lite',
        SENT,
      ),
    ).toBe(
      'vexa://google.com/googleaistudio-noreply/introducing-gemini-3-6-flash-and-3-5-flash-lite/2026-08-06',
    )
  })

  it('survives the normalization every promoted URL goes through', () => {
    const url = bodyArticleUrl('tinker@labs.example', 'Inkling-Small', SENT)
    expect(normalizeArticleUrl(url)).toBe(url)
  })
})
