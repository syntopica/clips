import { describe, expect, it } from 'vitest'
import type { WorkerJobState } from '../worker/worker-job-state.ts'
import { unansweredJobFailure } from './unanswered-job-failure.ts'

const failure = (job: WorkerJobState | null, excluded: string[] = []) =>
  unansweredJobFailure(job, 'j-1', 'q', excluded)

describe('unansweredJobFailure', () => {
  it('leaves a job that is still queued for the next run', () => {
    expect(failure({ state: 'queued', result: null })).toEqual({
      failure:
        'worker job j-1 on q has not ended (queued); a rerun collects it by its key',
      jobId: 'j-1',
      interrupted: true,
    })
  })

  it('stops the run for a job parked behind a quota wall', () => {
    expect(
      failure({ state: 'queued', result: null, cooling_until: 1 }),
    ).toMatchObject({ exhausted: true })
  })

  it('leaves an answer that came after the last poll for the next run', () => {
    expect(
      failure({
        state: 'succeeded',
        result: { result_id: 'r', control: null, output: { text: '{}' } },
      }),
    ).toMatchObject({ interrupted: true })
  })

  it('waits for a coordinator that cannot say how the job is', () => {
    expect(failure(null)).toMatchObject({ interrupted: true })
  })

  it.each(['expired', 'unacked_expired', 'cancelled', 'superseded'])(
    'leaves the clip of a job that ended as %s for the next run',
    (state) => {
      expect(failure({ state, result: null })).toEqual({
        failure: `worker job j-1 on q ended as ${state} before its answer was collected; the clip stays pending for the next run`,
        jobId: 'j-1',
        interrupted: true,
      })
    },
  )

  it('escalates a job that ended for any other reason', () => {
    expect(
      failure({ state: 'failed', result: null, error: 'runner_failed' }),
    ).toEqual({
      failure: 'worker job j-1 on q ended without an answer',
      jobId: 'j-1',
    })
  })
})
