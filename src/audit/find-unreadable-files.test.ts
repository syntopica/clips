import { chmodSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { ledgerRelativePath } from '../ledger/ledger-relative-path.ts'
import { brainWith } from './brain-fixture.ts'
import { findUnreadableFiles } from './find-unreadable-files.ts'
import { wikiPages } from './wiki-pages.ts'

const CLIP_ID = '01KYGGCN000000000000000000'
const PAGE = 'topics/a.md'

const clip = {
  kind: 'clip',
  directory: '/nowhere',
  metadata: { clip_id: CLIP_ID },
} as Clip

describe('findUnreadableFiles', () => {
  it('reports a corrupt ledger once', async () => {
    const brain = brainWith({ [ledgerRelativePath(CLIP_ID)]: '{' })

    expect(await findUnreadableFiles(brain, [clip])).toEqual([
      {
        check: 'unreadable-file',
        subject: ledgerRelativePath(CLIP_ID),
        detail: expect.stringContaining('ledger') as string,
      },
    ])
  })

  it('reports a page nobody may read once', async () => {
    const brain = brainWith({ [PAGE]: 'x\n', 'topics/b.md': 'y\n' })
    chmodSync(join(brain, PAGE), 0o000)

    expect(await findUnreadableFiles(brain, [])).toEqual([
      {
        check: 'unreadable-file',
        subject: PAGE,
        detail: expect.stringContaining('EACCES') as string,
      },
    ])
  })

  it('says nothing about a clip with no ledger or a readable wiki', async () => {
    expect(
      await findUnreadableFiles(brainWith({ [PAGE]: 'x' }), [clip]),
    ).toEqual([])
  })
})

it('stops on a page directory nobody may read, and skips a missing one', async () => {
  const brain = brainWith({ [PAGE]: 'x\n' })
  expect(await wikiPages(brain)).toEqual([PAGE])
  const locked = join(brain, 'topics')
  chmodSync(locked, 0o000)
  try {
    await expect(wikiPages(brain)).rejects.toMatchObject({ code: 'EACCES' })
  } finally {
    chmodSync(locked, 0o700)
  }
})
