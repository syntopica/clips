import { describe, expect, it } from 'vitest'
import { isKnownArticle } from './is-known-article.ts'

const OLD_ADDRESS = 'vexa://digest.example/a/weekly-roundup'

describe('isKnownArticle', () => {
  it('knows an email clip that was saved under its address without a day', () => {
    const keys = new Set([OLD_ADDRESS])

    expect(isKnownArticle(`${OLD_ADDRESS}/2026-08-06`, keys)).toBe(true)
  })

  it('does not take that old clip for a later message of the same subject', () => {
    const keys = new Set([OLD_ADDRESS])

    expect(isKnownArticle(`${OLD_ADDRESS}/2027-01-07`, keys)).toBe(false)
  })

  it('knows a resend whose first message has left the window', () => {
    const keys = new Set([`${OLD_ADDRESS}/2027-01-05`])

    expect(isKnownArticle(`${OLD_ADDRESS}/2027-01-07`, keys)).toBe(true)
    expect(isKnownArticle(`${OLD_ADDRESS}/2027-01-08`, keys)).toBe(false)
  })

  it('knows a web article by its key, not its spelling', () => {
    expect(
      isKnownArticle(
        'https://example.com/post/?utm_source=x',
        new Set(['https://example.com/post']),
      ),
    ).toBe(true)
  })
})
