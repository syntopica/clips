import { readdirSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { capturePage } from '../capture/capture-page.ts'
import { fetchUndrainedCaptures } from '../capture/fetch-undrained-captures.ts'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { promote } from '../harvest/promote/promote.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { drain } from './drain.ts'
import { harvest } from './harvest.ts'

vi.mock('../capture/capture-page.ts')
vi.mock('../capture/fetch-undrained-captures.ts')
vi.mock('../capture/mark-capture-drained.ts')
vi.mock('../harvest/promote/promote.ts')

const URL_SHARED = 'https://example.com/article'

describe('commands that write clips at the same time', () => {
  let store = ''

  beforeEach(() => {
    store = temporaryDir('drain-')
    initGitRepo(store)
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    vi.spyOn(process.stdout, 'write').mockReturnValue(true)
    vi.mocked(fetchUndrainedCaptures).mockResolvedValue([
      {
        capture_id: '1',
        url: URL_SHARED,
        note: null,
        capture_source: 'phone',
        captured_at: '2026-12-24T08:00:00.000Z',
      },
    ])
    vi.mocked(capturePage).mockImplementation(async (url) => {
      await sleep(300)
      return { html: '', url, page: null, reason: 'gone', temporary: false }
    })
    vi.mocked(promote).mockImplementation(async () => {
      await sleep(300)
      return EXIT_CODE.success
    })
  })

  const drainOnce = async (): Promise<number> => drain(store, 10, false)
  const promoteOnce = async (): Promise<number> =>
    harvest(store, store, {
      source: null,
      since: null,
      date: '2026-12-24',
      dryRun: false,
      promote: true,
      captureAll: false,
    })

  it.each([
    ['two drains', drainOnce, drainOnce],
    ['a drain and a promote', drainOnce, promoteOnce],
    ['two promotes', promoteOnce, promoteOnce],
  ])('lets one of %s run and refuses the other', async (_name, one, other) => {
    const codes = await Promise.all([one(), other()])

    expect(codes.toSorted()).toEqual([EXIT_CODE.success, EXIT_CODE.lockHeld])
    expect(await one()).toBe(EXIT_CODE.success)
  })

  it('writes a capture that two drains read once', async () => {
    await Promise.all([drainOnce(), drainOnce()])

    expect(
      readdirSync(store, { recursive: true, encoding: 'utf8' }).filter((path) =>
        path.endsWith('metadata.json'),
      ),
    ).toHaveLength(1)
  })
})
