import { describe, expect, it } from 'vitest'
import { matchesBodyArticle } from './matches-body-article.ts'

const location = {
  sender: 'a@digest.example',
  slug: 'weekly-roundup',
  date: '2026-08-06',
  text: null,
}

describe('matchesBodyArticle', () => {
  it.each([
    ['2026-08-06', true],
    ['2026-08-07', false],
    ['2026-08-13', false],
    ['2026-07-30', false],
  ])('takes only a message of that day: sent %s, %s', (sent, expected) => {
    expect(matchesBodyArticle(location, 'Weekly roundup', sent)).toBe(expected)
  })

  it('takes any day for an address without one', () => {
    expect(
      matchesBodyArticle(
        { ...location, date: null },
        'Weekly roundup',
        '2026-01-01',
      ),
    ).toBe(true)
  })

  it('needs the subject to match', () => {
    expect(matchesBodyArticle(location, 'Another one', '2026-08-06')).toBe(
      false,
    )
  })
})
