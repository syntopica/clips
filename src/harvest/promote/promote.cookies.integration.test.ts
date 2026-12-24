import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { temporaryDir } from '../../testing/temporary-dir.ts'
import { triageOutputPath } from '../triage/triage-output-path.ts'
import { mediumCookieJar } from './medium-cookie-jar.ts'
import { promoteArticles } from './promote-articles.ts'
import { promote } from './promote.ts'

vi.mock('./medium-cookie-jar.ts')
vi.mock('./promote-articles.ts')

const DATE = '2026-08-06'

const promoteTicked = async (url: string): Promise<number> => {
  const brain = temporaryDir('promote-brain-')
  const run = triageOutputPath(brain, DATE)
  mkdirSync(run, { recursive: true })
  writeFileSync(
    join(run, 'other.md'),
    `## Ingest (1)\n\n- [x] [T](${url}) - why\n`,
  )
  return promote(brain, temporaryDir('promote-clips-'), DATE)
}

describe('promote', () => {
  beforeEach(() => {
    vi.mocked(mediumCookieJar)
      .mockReset()
      .mockImplementation(() => {
        throw new Error('the keychain is locked')
      })
    vi.mocked(promoteArticles)
      .mockReset()
      .mockResolvedValue({ written: 1, failures: [] })
  })

  it('needs no cookies for a batch of only email articles', async () => {
    expect(
      await promoteTicked(`vexa://digest.example/a/weekly-roundup/${DATE}`),
    ).toBe(0)
    expect(promoteArticles).toHaveBeenCalledOnce()
  })

  it('stops before fetching a page when the cookies cannot be read', async () => {
    await expect(promoteTicked('https://example.com/a')).rejects.toThrow(
      'keychain',
    )
    expect(promoteArticles).not.toHaveBeenCalled()
  })
})
