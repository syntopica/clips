import { describe, expect, it } from 'vitest'

import { validateSyntopicaUrls } from './validate-syntopica-urls.ts'

describe('validateSyntopicaUrls', () => {
  it('inspects nested object and array leaves before overlays can hide credentials', () => {
    expect(() => {
      validateSyntopicaUrls({
        nested: [{ remote: 'https://user:private@example.test' }],
      })
    }).toThrow('credentials')
    expect(() => {
      validateSyntopicaUrls({
        disabled: null,
        enabled: false,
        count: 2,
        nested: ['git@example.test:repo'],
      })
    }).not.toThrow()
  })

  it('names the setting that holds the refused address', () => {
    expect(() => {
      validateSyntopicaUrls({
        clips: { inboxRepositoryUrl: 'https://user:private@example.test' },
      })
    }).toThrow(
      'clips.inboxRepositoryUrl: Remote URL must not contain credentials',
    )
    expect(() => {
      validateSyntopicaUrls({ a: { remotes: ['b', 'user@example.test:r'] } })
    }).toThrow('a.remotes: Remote URL')
  })

  it('reads an address in a free-text setting as prose', () => {
    expect(() => {
      validateSyntopicaUrls({
        capture: {
          screeningScope: 'Articles like https://example.com/?a=1, only.',
        },
        newsletter: {
          triageProfile: 'editor@example.com: see https://example.com/#top',
        },
      })
    }).not.toThrow()
  })

  it('still refuses a password in a free-text setting', () => {
    expect(() => {
      validateSyntopicaUrls({
        capture: { screeningScope: 'See https://user:private@example.test.' },
      })
    }).toThrow('capture.screeningScope: ')
  })
})
