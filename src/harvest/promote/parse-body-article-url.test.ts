import { describe, expect, it } from 'vitest'
import { bodyArticleUrl } from '../newsletter/body-article-url.ts'
import { parseBodyArticleUrl } from './parse-body-article-url.ts'

const SENDER = 'author@digest.example'
const DAY = '2026-08-06'

describe('parseBodyArticleUrl', () => {
  it('round-trips what bodyArticleUrl builds', () => {
    expect(
      parseBodyArticleUrl(bodyArticleUrl(SENDER, 'The Missing Piece', DAY)),
    ).toEqual({
      sender: SENDER,
      slug: 'the-missing-piece',
      date: DAY,
      text: null,
    })
  })

  it('reads the text of a later message of that day', () => {
    const url = bodyArticleUrl(SENDER, 'Brief', DAY, 'a1b2c3d4e5f6a1b2c3')
    expect(parseBodyArticleUrl(url)?.text).toBe('a1b2c3d4e5f6')
  })

  it('reads an address from before the day was part of it', () => {
    expect(
      parseBodyArticleUrl('vexa://digest.example/author/the-missing-piece'),
    ).toEqual({
      sender: SENDER,
      slug: 'the-missing-piece',
      date: null,
      text: null,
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
