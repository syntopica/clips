import { describe, expect, it, vi } from 'vitest'
import { agyReviewer } from './agy-reviewer.ts'

describe('agyReviewer', () => {
  // The runtime fallback selectReviewer cannot see: agy's Claude quota emptied
  // mid-batch on 2026-08-08 and synthesis continued on the gate's own model. A
  // gate marking its own work returns a verdict that reads exactly like a real
  // one, and so does one whose author nobody can name.
  it.each([
    ['gemini-4-hydrogen-medium', "this gate's own model"],
    ['worker:agy/gemini-4-hydrogen-medium', "this gate's own model"],
    ['worker:agy/some-other-model', 'cannot be placed'],
    ['worker:unreported', 'cannot be placed'],
    ['some-new-model', 'cannot be placed'],
  ])('escalates a diff written by %s', async (authorModel, reason) => {
    const fullDiff = vi.fn(async () => Promise.resolve('diff'))
    const outcome = await agyReviewer('gemini-4-hydrogen-medium').review({
      summary: 'a summary',
      authorModel,
      clipId: '01M098Y2MEC0V8XXXXXXXXXXXX',
      fullDiff,
      changedPaths: async () => Promise.resolve([]),
    })

    expect(outcome.verdict).toBe('claude')
    expect(outcome.reason).toContain(reason)
    // It escalates before reading the diff, so no model is spent on a verdict
    // that could not have counted.
    expect(fullDiff).not.toHaveBeenCalled()
  })
})
