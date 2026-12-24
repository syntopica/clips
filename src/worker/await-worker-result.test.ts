import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { captureStderr } from '../testing/capture-stderr.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { awaitWorkerResult } from './await-worker-result.ts'
import type { WorkerJobState } from './worker-job-state.ts'

const failedRow = { result_id: 'r', control: 'failed', output: null }

describe('awaitWorkerResult says why a job gave nothing', () => {
  beforeEach(() => {
    const tokenFile = join(temporaryDir('clips-worker-'), 'clips.token')
    writeFileSync(tokenFile, 'tok\n')
    vi.stubEnv('CLIPS_WORKER_URL', 'http://127.0.0.1:1/')
    vi.stubEnv('CLIPS_WORKER_TOKEN_FILE', tokenFile)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it.each<[string, WorkerJobState, string]>([
    [
      'the error of a failed job',
      { state: 'failed', result: failedRow, error: 'runner_failed' },
      'runner_failed',
    ],
    [
      'the control state when the coordinator names no error',
      { state: 'failed', result: failedRow },
      'failed',
    ],
    [
      'the state of a job the wait ran out on',
      { state: 'queued', result: null },
      'still queued when the wait ran out; a rerun collects it',
    ],
    [
      'the quota wall a job is parked behind',
      { state: 'queued', result: null, cooling_until: 1 },
      'parked behind a quota wall; a rerun collects it',
    ],
  ])('names %s', async (_name, job, reason) => {
    vi.stubGlobal('fetch', async () =>
      Promise.resolve(new Response(JSON.stringify(job))),
    )
    let result: unknown
    const { stderr } = await captureStderr(async () => {
      result = await awaitWorkerResult('j-1', { pollMs: 0, waitMs: 0 })
      return 0
    })
    expect(result).toBeNull()
    expect(stderr).toBe(`worker job j-1 gave no answer: ${reason}\n`)
  })
})
