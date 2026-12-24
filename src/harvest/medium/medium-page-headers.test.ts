import { describe, expect, it } from 'vitest'
import { mediumPageHeaders } from './medium-page-headers.ts'

const cookies = new Map([['sid', 'secret']])

describe('mediumPageHeaders', () => {
  it('sends the session to Medium', () => {
    expect(
      mediumPageHeaders('https://a.medium.com/post-0123456789ab', cookies),
    ).toHaveProperty('Cookie')
  })

  it.each([
    'https://publication.example/post-0123456789ab',
    'https://notmedium.com/post-0123456789ab',
    'http://medium.com/post-0123456789ab',
  ])('sends no session to %s', (url) => {
    expect(mediumPageHeaders(url, cookies)).not.toHaveProperty('Cookie')
  })
})
