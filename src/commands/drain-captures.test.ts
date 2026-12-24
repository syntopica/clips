import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { capturePage } from '../capture/capture-page.ts'
import type { CapturedPage } from '../capture/captured-page.ts'
import { markCaptureDrained } from '../capture/mark-capture-drained.ts'
import { MAX_DRAIN_ATTEMPTS } from '../capture/max-drain-attempts.ts'
import type { UndrainedCapture } from '../capture/undrained-capture.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { drainCaptures } from './drain-captures.ts'

vi.mock('../capture/capture-page.ts', () => ({ capturePage: vi.fn() }))
vi.mock('../capture/mark-capture-drained.ts', () => ({
  markCaptureDrained: vi.fn(async () => Promise.resolve()),
}))

const ARTICLE = 'https://example.com/article'

const capture = (id: string, url: string): UndrainedCapture => ({
  capture_id: id,
  url,
  note: null,
  capture_source: 'phone',
  captured_at: '2026-12-24T08:00:00.000Z',
})

const page = (url: string, temporary = false): CapturedPage => ({
  html: '<p>text</p>',
  url,
  page: temporary
    ? null
    : {
        title: 'An article',
        url,
        author: null,
        body: 'text',
        extractor: 'defuddle',
        siteExtractor: false,
      },
  reason: temporary ? 'fetch failed: timed out' : null,
  temporary,
})

const clipsIn = (store: string): string[] =>
  readdirSync(store, { recursive: true, encoding: 'utf8' }).filter((path) =>
    path.endsWith('metadata.json'),
  )

describe('drainCaptures', () => {
  let store = ''

  beforeEach(() => {
    store = temporaryDir('drain-')
    initGitRepo(store)
    vi.mocked(capturePage).mockReset()
    vi.mocked(markCaptureDrained).mockClear()
    vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    vi.spyOn(process.stdout, 'write').mockReturnValue(true)
  })

  it('writes one clip for an article shared twice before the drain', async () => {
    vi.mocked(capturePage).mockResolvedValue(page(ARTICLE))

    const counts = await drainCaptures(
      [capture('1', ARTICLE), capture('2', `${ARTICLE}?utm_source=x`)],
      store,
      new Set(),
    )

    expect(counts).toMatchObject({ clipped: 1, alreadyClipped: 1 })
    expect(clipsIn(store)).toHaveLength(1)
    expect(markCaptureDrained).toHaveBeenCalledTimes(2)
  })

  it('keeps two pages of one site that differ only in their query', async () => {
    vi.mocked(capturePage).mockImplementation(async (url) =>
      Promise.resolve(page(url)),
    )

    const counts = await drainCaptures(
      [
        capture('1', 'https://forum.example/item?id=1'),
        capture('2', 'https://forum.example/item?id=2'),
      ],
      store,
      new Set(),
    )

    expect(counts).toMatchObject({ clipped: 2, alreadyClipped: 0 })
    expect(clipsIn(store)).toHaveLength(2)
  })

  it('knows an article by the address a short link led to', async () => {
    vi.mocked(capturePage).mockResolvedValue(page(ARTICLE))

    const counts = await drainCaptures(
      [capture('1', 'https://short.example/x'), capture('2', ARTICLE)],
      store,
      new Set(),
    )

    expect(counts).toMatchObject({ clipped: 1, alreadyClipped: 1 })
    const metadata: unknown = JSON.parse(
      readFileSync(join(store, clipsIn(store)[0] ?? ''), 'utf8'),
    )
    expect(metadata).toMatchObject({
      url: 'https://short.example/x',
      normalized_url: ARTICLE,
      site: 'example.com',
    })
  })

  it('leaves a capture it could not reach in the inbox, up to the limit', async () => {
    vi.mocked(capturePage).mockResolvedValue(page(ARTICLE, true))
    const drain = async () =>
      drainCaptures([capture('1', ARTICLE)], store, new Set())

    for (let attempt = 1; attempt < MAX_DRAIN_ATTEMPTS; attempt += 1)
      expect(await drain()).toMatchObject({ failed: 1, withoutBody: 0 })
    expect(clipsIn(store)).toEqual([])
    expect(markCaptureDrained).not.toHaveBeenCalled()

    expect(await drain()).toMatchObject({ failed: 0, withoutBody: 1 })
    expect(clipsIn(store)).toHaveLength(1)
    expect(markCaptureDrained).toHaveBeenCalledOnce()
  })
})
