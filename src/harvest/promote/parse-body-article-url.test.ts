import { describe, expect, it } from 'vitest'
import { bodyArticleUrl } from '../newsletter/body-article-url.ts'
import { parseBodyArticleUrl } from './parse-body-article-url.ts'

describe('parseBodyArticleUrl', () => {
  it('round-trips what bodyArticleUrl builds', () => {
    expect(
      parseBodyArticleUrl(
        bodyArticleUrl(
          'author@digest.example',
          'The Missing Piece',
          '2026-08-06',
        ),
      ),
    ).toEqual({
      sender: 'author@digest.example',
      slug: 'the-missing-piece',
      date: '2026-08-06',
    })
  })

  it('reads an address from before the day was part of it', () => {
    expect(
      parseBodyArticleUrl('vexa://digest.example/author/the-missing-piece'),
    ).toEqual({
      sender: 'author@digest.example',
      slug: 'the-missing-piece',
      date: null,
    })
  })

  it('rejects an https URL', () => {
    expect(
      parseBodyArticleUrl('https://medium.com/@a/post-000000000001'),
    ).toBeNull()
  })

  it('rejects a vexa URL missing its slug', () => {
    expect(parseBodyArticleUrl('vexa://digest.example/author')).toBeNull()
    expect(parseBodyArticleUrl('vexa://digest.example/author/')).toBeNull()
  })
})
