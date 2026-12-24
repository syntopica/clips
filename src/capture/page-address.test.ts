import { describe, expect, it } from 'vitest'
import { pageAddress } from './page-address.ts'

const SHORT = 'https://short.example/x'

describe('pageAddress', () => {
  it('is where a redirect ended', () => {
    const served = 'https://example.com/article?gi=1a2b'
    expect(pageAddress(SHORT, served)).toBe(served)
  })

  // Each of these is one address for every page of its site, so taking it as
  // the clip's identity would drop the next capture as a duplicate.
  it.each([
    'https://example.com/login?next=%2Farticle',
    'https://consent.example.com/m?continue=https://example.com/watch',
    'https://example.com/',
  ])('stays the captured one when the redirect ended on %s', (served) => {
    expect(pageAddress(SHORT, served)).toBe(SHORT)
  })
})
