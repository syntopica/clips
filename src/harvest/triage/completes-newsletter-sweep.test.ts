import { describe, expect, it } from 'vitest'
import { completesNewsletterSweep } from './completes-newsletter-sweep.ts'

const RUN_DATE = '2026-08-08'
const run = { newsletterSwept: true, emailCount: 3, missingBodies: [] }

describe('completesNewsletterSweep', () => {
  it('moves the window after a sweep that read all its mail', () => {
    expect(completesNewsletterSweep(run, RUN_DATE)).toBe(true)
  })

  it('does not when the store had no mail at all', () => {
    expect(completesNewsletterSweep({ ...run, emailCount: 0 }, RUN_DATE)).toBe(
      false,
    )
  })

  it.each([
    ['2026-08-07', false],
    ['2026-07-31', true],
  ])('waits a week for the body of a message sent %s', (sent, expected) => {
    expect(
      completesNewsletterSweep({ ...run, missingBodies: [sent] }, RUN_DATE),
    ).toBe(expected)
  })
})
