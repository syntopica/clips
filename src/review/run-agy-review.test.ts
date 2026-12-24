import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeCommand } from '../testing/fake-command.ts'
import { runAgyReview } from './run-agy-review.ts'

describe('runAgyReview', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('escalates a diff too large to hand over instead of stopping the run', async () => {
    const bin = fakeCommand('agy', 'exit 0')
    vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)

    // Over the limit on one argument and on the whole list alike.
    const outcome = await runAgyReview('fine', 'x'.repeat(8 * 1024 * 1024))

    expect(outcome).toEqual({
      verdict: 'claude',
      reason: 'agy returned no verdict: agy could not be started: E2BIG',
    })
  })
})
