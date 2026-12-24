import { describe, expect, it } from 'vitest'
import { WorkerRequestError } from '../worker/worker-request-error.ts'
import { WorkerRetriesExhaustedError } from '../worker/worker-retries-exhausted-error.ts'
import { unsubmittedJobFailure } from './unsubmitted-job-failure.ts'

describe('unsubmittedJobFailure', () => {
  it.each<[string, Error]>([
    ['a coordinator that is away', new WorkerRequestError('away', null)],
    ['a coordinator that is failing', new WorkerRequestError('5xx', 503)],
    ['content with no key left', new WorkerRetriesExhaustedError()],
  ])('leaves the clip pending for %s', (_name, error) => {
    expect(unsubmittedJobFailure(error, 'q')).toEqual({
      failure: `q: ${error.message}`,
      interrupted: true,
    })
  })

  it('fails a clip whose job is over the payload limit', () => {
    const error = new WorkerRequestError('too large', 413)
    expect(unsubmittedJobFailure(error, 'q')).toEqual({
      failure: 'q: too large',
    })
  })

  it('throws what every later clip would meet too', () => {
    const error = new WorkerRequestError('unauthorized', 401)
    expect(() => unsubmittedJobFailure(error, 'q')).toThrow(error)
  })
})
