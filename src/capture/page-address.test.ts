import { describe, expect, it } from 'vitest'
import { pageAddress } from './page-address.ts'

const SHORT = 'https://short.example/x'

describe('pageAddress', () => {
  it('is where a redirect ended', () => {
    const served = 'https://example.com/article?gi=1a2b'
    expect(pageAddress(SHORT, served)).toBe(served)
  })

  it.each([
    ['https://example.com/post/a-name', 'https://www.example.com/en/a-name'],
    ['https://qa.example/q/123', 'https://qa.example/questions/123/a-title'],
    [
      'https://old.example/stories/renamed-post',
      'https://medium.com/@a/post-0123456789ab',
    ],
  ])('is the served one when %s still names the page', (captured, served) => {
    expect(pageAddress(captured, served)).toBe(served)
  })

  it.each([
    'https://news.example/privacy-choices',
    'https://news.example/we-moved',
    'https://sso.example/start',
  ])('does not take %s for the article that led there', (served) => {
    const article = 'https://news.example/2026/a-long-article'

    expect(pageAddress(article, served)).toBe(article)
  })

  // Each of these is one address for every page of its site, so taking it as
  // the clip's identity would drop the next capture as a duplicate.
  it.each([
    'https://example.com/login?next=%2Farticle',
    'https://consent.example.com/m?continue=https://example.com/watch',
    'https://example.com/',
    'https://example.com/login',
  ])('stays the captured one when the redirect ended on %s', (served) => {
    expect(pageAddress(SHORT, served)).toBe(SHORT)
  })
})
