import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { temporaryDir } from '../testing/temporary-dir.ts'
import { submitWorkerJob } from './submit-worker-job.ts'
import { WorkerRetriesExhaustedError } from './worker-retries-exhausted-error.ts'

describe('submitWorkerJob', () => {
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

  it('names the case where all four keys of the content are used up', async () => {
    const keys: string[] = []
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      if (typeof init.body === 'string') {
        const job = JSON.parse(init.body) as { idempotency_key: string }
        keys.push(job.idempotency_key)
      }
      return Promise.resolve(
        Response.json({ id: 'j', state: 'succeeded', result: null }),
      )
    })

    await expect(submitWorkerJob({ idempotency_key: 'k' })).rejects.toThrow(
      WorkerRetriesExhaustedError,
    )
    expect(keys).toEqual(['k', 'k:r1', 'k:r2', 'k:r3'])
  })
})
