import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { workerSynthesisDigest } from './worker-synthesis-digest.ts'

const job = {
  model: 'm',
  step: 'select',
  prompt: 'p',
  excluded: [],
  attempt: '',
}

describe('workerSynthesisDigest', () => {
  it('keeps the key of a plain job, so what an older run queued is collected', () => {
    expect(workerSynthesisDigest(job)).toBe(
      createHash('sha256').update('m\nselect\np').digest('hex'),
    )
  })

  it('gives a clip refused since the last run a new key', () => {
    const keys = ['', 'one rejection', 'two rejections'].map((attempt) =>
      workerSynthesisDigest({ ...job, attempt }),
    )
    expect(new Set(keys).size).toBe(3)
  })
})
