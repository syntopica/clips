import { describe, expect, it } from 'vitest'
import { matchesSensitiveDomain } from './matches-sensitive-domain.ts'
import { sensitiveDomainEntry } from './sensitive-domain-entry.ts'

describe('sensitiveDomainEntry', () => {
  it('leaves out what follows a #', () => {
    const entry = sensitiveDomainEntry('Example.com # note', 1)

    expect(matchesSensitiveDomain('mail.example.com', [entry ?? ''])).toBe(
      'example.com',
    )
    expect(sensitiveDomainEntry('  # only a note', 2)).toBeNull()
    expect(sensitiveDomainEntry('', 3)).toBeNull()
  })

  it.each(['https://example.com', '*.example.com', 'example.com/path', 'bank'])(
    'refuses %s with its line, because no site could match it',
    (line) => {
      expect(() => sensitiveDomainEntry(line, 4)).toThrow(/line 4: .*host/u)
    },
  )
})
