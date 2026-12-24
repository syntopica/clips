import { expect, it } from 'vitest'
import { fakeWorkerSynthesisPort } from '../testing/fake-worker-synthesis-port.ts'
import { ollamaWorkerAnswer } from '../testing/ollama-worker-answer.ts'
import { workerReviewer } from './worker-reviewer.ts'

it('sends nothing when a changed file is in a sensitive directory', async () => {
  // Git lists the file, whatever the diff's own headers can be read as.
  const approval = ollamaWorkerAnswer({ verdict: 'apply', reason: 'sound' })
  const { port, calls } = fakeWorkerSynthesisPort(approval, approval)
  const path = 'topics/a.md'

  const outcome = await workerReviewer(port).review({
    summary: 'a summary',
    authorModel: 'worker:openrouter/some-model',
    clipId: '01M098Y2MEC0V8XXXXXXXXXXXX',
    fullDiff: async () =>
      Promise.resolve(`diff --git a/${path} b/${path}\n+A new line.\n`),
    changedPaths: async () => Promise.resolve([path, 'people/someone.md']),
  })

  expect(outcome.verdict).toBe('claude')
  expect(outcome.reason).toContain('people/')
  expect(calls).toEqual([])
})
