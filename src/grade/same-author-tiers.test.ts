import { describe, expect, it } from 'vitest'
import { providersOutsideAuthor } from './providers-outside-author.ts'
import { sameAuthorTiers } from './same-author-tiers.ts'

const CLAUDE = 'worker:claude/x'

describe('sameAuthorTiers', () => {
  it('holds for two models one provider served', () => {
    expect(sameAuthorTiers('worker:openrouter/a', 'worker:openrouter/b')).toBe(
      true,
    )
  })

  it.each([
    ['another provider', CLAUDE, 'worker:openrouter/a'],
    ['an author nobody can place', 'worker:unreported', 'worker:unreported'],
    ['a model of agy against the whole of agy', 'worker:agy', CLAUDE],
  ])('fails for %s', (_name, first, second) => {
    expect(sameAuthorTiers(first, second)).toBe(false)
  })
})

describe('providersOutsideAuthor', () => {
  it('leaves only the author free', () => {
    expect(providersOutsideAuthor(CLAUDE)).not.toContain('claude')
    expect(providersOutsideAuthor(CLAUDE)).toEqual(
      expect.arrayContaining(['codex', 'agy', 'ollama', 'openrouter']),
    )
  })
})
