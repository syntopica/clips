import { describe, expect, it } from 'vitest'
import { fakeWorkerSynthesisPort } from '../testing/fake-worker-synthesis-port.ts'
import { ollamaWorkerAnswer as answer } from '../testing/ollama-worker-answer.ts'
import { runWorkerSynthesisFixture } from '../testing/run-worker-synthesis-fixture.ts'

const unused = answer({ pages: [], needs_claude: false, reason: 'unused' })

describe('workerSynthesizer correcting a refused draft', () => {
  it('shows the draft pages without a selection pass, to their author only', async () => {
    const { port, calls } = fakeWorkerSynthesisPort(unused, unused)
    const excluded: string[] = []
    await runWorkerSynthesisFixture(
      {
        ...port,
        excluding: (providers) => {
          excluded.push(...providers)
          return port
        },
      },
      'Correct it in place',
      { author: 'worker:claude/x', pages: ['topics/c.md'] },
    )

    expect(calls.map((call) => call.step)).toEqual(['write'])
    expect(calls[0]?.prompt).toContain(
      '--- BEGIN WIKI PAGE topics/c.md ---\nold c',
    )
    expect(calls[0]?.prompt).toContain('Correct it in place')
    expect(excluded).toContain('openrouter')
    expect(excluded).not.toContain('claude')
  })
})
