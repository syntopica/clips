import { beforeEach, describe, expect, it } from 'vitest'
import { fakeWorkerSynthesisPort } from '../testing/fake-worker-synthesis-port.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { rememberSelections } from './remember-selections.ts'
import type { WorkerInferenceAnswer } from './worker-inference-answer.ts'

const chosen: WorkerInferenceAnswer = { text: '{}', executor: null, jobId: 's' }

describe('rememberSelections', () => {
  let worktree = ''

  const run = async (write: WorkerInferenceAnswer, prompt = 'clip') => {
    const { port, calls } = fakeWorkerSynthesisPort(chosen, write)
    const remembering = rememberSelections(port, worktree)
    const options = { reserveBytes: 0 }
    const selected = await remembering.infer('select', prompt, {}, options)
    await remembering.infer('write', 'pages', {}, options)
    expect(selected).toEqual(chosen)
    return calls.map(({ step }) => step)
  }

  beforeEach(() => {
    worktree = temporaryDir('clips-selections-')
    initGitRepo(worktree)
  })

  it('asks once while the writing job has not ended', async () => {
    const waiting = { failure: 'has not ended', interrupted: true } as const

    expect(await run(waiting)).toEqual(['select', 'write'])
    expect(await run(waiting)).toEqual(['write'])
    expect(await run(waiting, 'another clip')).toEqual(['select', 'write'])
  })

  it.each<WorkerInferenceAnswer>([chosen, { failure: 'runner failed' }])(
    'asks again once the writing pass has ended',
    async (ended) => {
      await run(ended)

      expect(await run(ended)).toEqual(['select', 'write'])
    },
  )
})
