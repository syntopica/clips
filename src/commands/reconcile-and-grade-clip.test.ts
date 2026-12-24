import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { withSyntopicaConfig } from '../config/with-syntopica-config.ts'
import { createdPages } from '../grade/created-pages.ts'
import { nestedWikiConfig } from '../testing/nested-wiki-config.ts'
import { reconcileAndGradeClip } from './reconcile-and-grade-clip.ts'

vi.mock('../reconcile/reconcile-clip.ts', () => ({ reconcileClip: vi.fn() }))
vi.mock('../grade/created-pages.ts', () => ({
  createdPages: vi.fn(
    async (_repository: string, _base: string, paths: string[]) =>
      Promise.resolve(paths),
  ),
}))
vi.mock('../ledger/read-ledger-safely.ts', () => ({
  readLedgerSafely: async () =>
    Promise.resolve({
      kind: 'readable',
      ledger: {
        brainBaseCommit: 'base',
        pagesTouched: ['topics/a.md'],
        synthesizer: { model: 'm' },
      },
    }),
}))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reconcileAndGradeClip', () => {
  it('finds the pages of a wiki kept in a subdirectory', async () => {
    const { data, config } = nestedWikiConfig()
    const grade = vi.fn().mockResolvedValue(0)

    await withSyntopicaConfig(config, async () =>
      reconcileAndGradeClip(
        { brain: data, clips: data },
        { metadata: { clip_id: 'c' } } as Clip,
        'commit',
        { grade },
      ),
    )

    expect(vi.mocked(createdPages).mock.calls[0]?.[2]).toEqual([
      'brain/topics/a.md',
    ])
    expect(grade).toHaveBeenCalledWith(data, data, ['topics/a.md'], 'm')
  })
})
