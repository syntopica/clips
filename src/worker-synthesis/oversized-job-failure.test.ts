import { describe, expect, it } from 'vitest'
import { oversizedJobFailure } from './oversized-job-failure.ts'

describe('oversizedJobFailure', () => {
  it('fails the clip, not the run, with both numbers', () => {
    expect(oversizedJobFailure({ a: 'x'.repeat(92) }, 'q', 99)).toEqual({
      failure:
        "q: the job is 100 bytes, over the worker's 99-byte max_payload_bytes",
    })
  })

  it('lets a job at the limit through', () => {
    expect(oversizedJobFailure({ a: 'x'.repeat(92) }, 'q', 100)).toBeNull()
  })
})
