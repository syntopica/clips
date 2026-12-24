import { describe, expect, it } from 'vitest'
import { trackWorkerJobIds } from './track-worker-job-ids.ts'
import type { WorkerSynthesisPort } from './worker-synthesis-port.ts'

describe('trackWorkerJobIds', () => {
  it('keeps the id of every submitted job and passes each answer through', async () => {
    const answers = [
      { text: 'a', executor: null, jobId: 'job-1' },
      { failure: 'refused before submission' },
      { failure: 'no answer', jobId: 'job-2' },
    ]
    const port: WorkerSynthesisPort = {
      infer: async () =>
        Promise.resolve(answers.shift() ?? { failure: 'none' }),
      excluding: () => port,
    }
    const tracked = trackWorkerJobIds(port)
    expect(
      await tracked.port.infer('select', 'p', {}, { reserveBytes: 0 }),
    ).toEqual({
      text: 'a',
      executor: null,
      jobId: 'job-1',
    })
    await tracked.port.infer('write', 'p', {}, { reserveBytes: 0 })
    await tracked.port.infer('write', 'p', {}, { reserveBytes: 0 })
    expect(tracked.jobIds).toEqual(['job-1', 'job-2'])
  })

  it('keeps tracking through a port narrowed by an exclusion', async () => {
    const port: WorkerSynthesisPort = {
      infer: async () => Promise.resolve({ failure: 'x', jobId: 'job-3' }),
      excluding: () => port,
    }
    const tracked = trackWorkerJobIds(port)
    await tracked.port
      .excluding(['agy'])
      .infer('review', 'p', {}, { reserveBytes: 0 })
    expect(tracked.jobIds).toEqual(['job-3'])
  })
})
