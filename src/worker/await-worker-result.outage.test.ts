import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { captureStderr } from '../testing/capture-stderr.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { awaitWorkerResult } from './await-worker-result.ts'
import type { WorkerResult } from './worker-result.ts'

const row = { result_id: 'r', control: null, output: { text: 'answer' } }

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status })

const awaiting = async (
  answers: (() => Response)[],
  waitMs = 1_000,
): Promise<{ result: WorkerResult | null; stderr: string }> => {
  vi.stubGlobal('fetch', async () => {
    const answer = answers.shift()
    if (answer === undefined) throw new Error('unexpected request')
    return Promise.resolve(answer())
  })
  let result: WorkerResult | null = null
  const { stderr } = await captureStderr(async () => {
    result = await awaitWorkerResult('j-1', { pollMs: 0, waitMs })
    return 0
  })
  return { result, stderr }
}

const refused = (): Response => {
  throw new TypeError('fetch failed')
}

describe('awaitWorkerResult while the coordinator is away', () => {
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

  it('collects the result on the poll after one that failed', async () => {
    const { result } = await awaiting([
      refused,
      () => json({ error: 'restarting' }, 503),
      () => json({ state: 'succeeded', result: row }),
      () => json({}),
    ])

    expect(result).toEqual(row)
  })

  it('keeps an answer whose acknowledgement failed', async () => {
    const { result, stderr } = await awaiting([
      () => json({ state: 'succeeded', result: row }),
      refused,
    ])

    expect(result).toEqual(row)
    expect(stderr).toContain('the result is used anyway')
  })

  it('gives up at the deadline and says the coordinator was away', async () => {
    const { result, stderr } = await awaiting([refused], 0)

    expect(result).toBeNull()
    expect(stderr).toContain('the coordinator was not answering')
  })

  it('does not wait on a refusal that will not change', async () => {
    await expect(
      awaiting([() => json({ error: 'unauthorized' }, 401)]),
    ).rejects.toThrow('worker GET /v1/jobs/j-1 refused: 401 unauthorized')
  })
})
