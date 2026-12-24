import { describe, expect, it } from 'vitest'
import { formatPromoteFailures } from './format-promote-failures.ts'

const failure = {
  url: 'https://example.com/a',
  title: 'A',
  topic: 'other',
  attempts: 2,
  lastError: '403',
  lastAttemptAt: '2026-08-06T00:00:00Z',
}
const DATE = '2026-08-06'

describe('formatPromoteFailures', () => {
  it('repeats the flag that took the entries without a tick', () => {
    expect(formatPromoteFailures([failure], DATE, true, [failure])).toContain(
      `clips harvest --promote --capture-all --date ${DATE}\n`,
    )
  })

  it('says which entries the command leaves out for want of a tick', () => {
    const text = formatPromoteFailures([failure], DATE, false, [])

    expect(text).toContain(`clips harvest --promote --date ${DATE}\n`)
    expect(text).toContain('403 (not ticked')
  })

  it('names the command that tries them again, since nothing else does', () => {
    const text = formatPromoteFailures([failure], DATE, false, [failure])

    expect(text).toContain('clips harvest --promote --date 2026-08-06')
    expect(text).not.toContain('automatically')
    expect(text).not.toContain('not ticked')
  })
})
