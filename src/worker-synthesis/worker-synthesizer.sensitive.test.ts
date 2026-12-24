import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { fakeWorkerSynthesisPort } from '../testing/fake-worker-synthesis-port.ts'
import { ollamaWorkerAnswer as answer } from '../testing/ollama-worker-answer.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { workerSynthesizer } from './worker-synthesizer.ts'

const PRIVATE_PAGE = 'people/someone.md'

const synthesizeChoosing = async (pages: string[], correcting = false) => {
  const { port, calls } = fakeWorkerSynthesisPort(
    answer({ pages, needs_claude: false, reason: 'r' }),
    answer({ pages: [], needs_claude: false, reason: 'nothing new' }),
  )
  const clipDirectory = temporaryDir('worker-clip-')
  writeFileSync(join(clipDirectory, 'index.md'), 'Body.\n')
  const worktree = temporaryDir('worker-wt-')
  for (const directory of ['topics', 'people'])
    mkdirSync(join(worktree, directory))
  writeFileSync(
    join(worktree, 'index.md'),
    '- [[people/someone]] — private summary\n- [[topics/a]] — about a\n',
  )
  writeFileSync(join(worktree, 'topics', 'a.md'), 'old a\n')
  writeFileSync(join(worktree, PRIVATE_PAGE), 'private text\n')
  const result = await workerSynthesizer(port).synthesize({
    clipDirectory,
    worktree,
    guidance: '',
    ...(correcting ? { correction: { author: 'worker:claude/x', pages } } : {}),
  })
  return { result, calls, sent: calls.map((call) => call.prompt).join('\n') }
}

describe('workerSynthesizer and the sensitive page directories', () => {
  it('never sends such a page, its name or its summary', async () => {
    const { sent, calls } = await synthesizeChoosing([
      PRIVATE_PAGE,
      'topics/a.md',
    ])

    expect(calls.map((call) => call.step)).toEqual(['select', 'write'])
    expect(sent).toContain('old a')
    expect(sent).not.toMatch(/private (?:text|summary)|people\/someone/u)
  })

  it('escalates the clip when no other page was chosen', async () => {
    const { result, calls } = await synthesizeChoosing(['people/someone'])

    expect(calls.map((call) => call.step)).toEqual(['select'])
    expect(result.needsClaude).toBe(true)
    expect(result.reason).toContain('never sent to a synthesis transport')
  })

  it('sends nothing to correct a draft of such a page', async () => {
    const { result, calls } = await synthesizeChoosing([PRIVATE_PAGE], true)

    expect(calls).toEqual([])
    expect(result.needsClaude).toBe(true)
  })
})
