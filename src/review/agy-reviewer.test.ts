import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeCommand } from '../testing/fake-command.ts'
import { agyReviewer } from './agy-reviewer.ts'

const REVIEW_MODEL = 'gemini-4-hydrogen-medium'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('agyReviewer', () => {
  const review = async (script: string, changed: string[] = []) => {
    const bin = fakeCommand('agy', script)
    vi.stubEnv('PATH', `${bin}:${process.env['PATH'] ?? ''}`)
    const path = 'topics/a.md'
    return agyReviewer(REVIEW_MODEL).review({
      summary: 'a summary',
      authorModel: 'codex',
      clipId: '01M098Y2MEC0V8XXXXXXXXXXXX',
      fullDiff: async () =>
        Promise.resolve(
          `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n@@ -1 +1,2 @@\n one\n+two\n`,
        ),
      changedPaths: async () => Promise.resolve([path, ...changed]),
    })
  }

  it('leaves the clip pending when the quota is spent', async () => {
    const outcome = await review(
      'echo "Error: Individual quota reached. Please upgrade your subscription to increase your limits."; exit 1',
    )

    expect(outcome.verdict).toBe('exhausted')
  })

  it('says what agy printed when it failed for another reason', async () => {
    expect(await review('echo "no such model" >&2; exit 1')).toEqual({
      verdict: 'claude',
      reason: 'agy returned no verdict: no such model',
    })
  })

  it('reads the verdict agy gave', async () => {
    const outcome = await review(
      `echo '{"status":"SUCCESS","structured_output":{"verdict":"apply","reason":""}}'`,
    )

    expect(outcome.verdict).toBe('apply')
  })

  it('never sends a diff whose changed files include a sensitive page', async () => {
    const outcome = await review('touch "$0.ran"', ['people/someone.md'])

    expect(outcome.reason).toContain('people/')
  })

  // The runtime fallback selectReviewer cannot see: agy's Claude quota emptied
  // mid-batch on 2026-08-08 and synthesis continued on the gate's own model. A
  // gate marking its own work returns a verdict that reads exactly like a real
  // one, and so does one whose author nobody can name.
  it.each([
    [REVIEW_MODEL, "this gate's own model"],
    [`worker:agy/${REVIEW_MODEL}`, "this gate's own model"],
    ['worker:agy/some-other-model', 'cannot be placed'],
    ['worker:unreported', 'cannot be placed'],
    ['some-new-model', 'cannot be placed'],
  ])('escalates a diff written by %s', async (authorModel, reason) => {
    const fullDiff = vi.fn(async () => Promise.resolve('diff'))
    const outcome = await agyReviewer(REVIEW_MODEL).review({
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
