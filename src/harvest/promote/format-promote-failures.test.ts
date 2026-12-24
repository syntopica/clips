import { describe, expect, it } from 'vitest'
import { formatPromoteFailures } from './format-promote-failures.ts'

describe('formatPromoteFailures', () => {
  it('names the command that tries them again, since nothing else does', () => {
    const text = formatPromoteFailures(
      [
        {
          url: 'https://example.com/a',
          title: 'A',
          topic: 'other',
          attempts: 2,
          lastError: '403',
          lastAttemptAt: '2026-08-06T00:00:00Z',
        },
      ],
      '2026-08-06',
    )

    expect(text).toContain('clips harvest --promote --date 2026-08-06')
    expect(text).not.toContain('automatically')
  })
})
