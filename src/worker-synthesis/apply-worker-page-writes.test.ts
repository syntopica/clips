import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { applyWorkerPageWrites } from './apply-worker-page-writes.ts'

const CURATED = 'topics/curated.md'
const REVIEWED = '---\ntitle: C\nreviewed: true\n---\n\nx\n'

const page = (sources: string) =>
  `---\ntitle: X\nsources:\n${sources}---\n\nA claim [S1]. New [SNEW].\n`

describe('applyWorkerPageWrites', () => {
  it('writes a rewritten page with its committed sources back in order', async () => {
    const worktree = temporaryDir('clips-apply-')
    mkdirSync(join(worktree, 'brain', 'topics'), { recursive: true })
    const path = 'brain/topics/x.md'
    writeFileSync(
      join(worktree, path),
      page('  - https://a.example\n  - https://b.example\n'),
    )

    const written = await applyWorkerPageWrites(
      worktree,
      [
        {
          path,
          content: page(
            '  - https://b.example\n  - https://a.example\n  - https://new.example\n',
          ),
        },
      ],
      [path],
      ['brain/topics'],
    )

    expect(written).toEqual([path])
    expect(readFileSync(join(worktree, path), 'utf8')).toBe(
      page(
        '  - https://a.example\n  - https://b.example\n  - https://new.example\n',
      ),
    )
  })

  const link = async (files: Record<string, string>) => {
    const worktree = temporaryDir('clips-apply-')
    mkdirSync(join(worktree, 'topics'), { recursive: true })
    for (const [path, content] of Object.entries(files))
      writeFileSync(join(worktree, path), content)
    const written = await applyWorkerPageWrites(
      worktree,
      [{ path: 'topics/new.md', content: 'new', link_from: CURATED }],
      Object.keys(files),
      ['topics'],
    )
    return { worktree, written }
  }

  it('links a new page from another shown page than a reviewed one', async () => {
    const other = 'topics/open.md'
    const { worktree, written } = await link({
      [CURATED]: REVIEWED,
      [other]: 'open\n',
    })

    expect(written).toEqual(['topics/new.md', other])
    expect(readFileSync(join(worktree, CURATED), 'utf8')).toBe(REVIEWED)
    expect(readFileSync(join(worktree, other), 'utf8')).toContain(
      '[[topics/new]]',
    )
  })

  it('says a new page has only reviewed pages to be linked from', async () => {
    const { written } = await link({ [CURATED]: REVIEWED })

    expect(written).toContain(
      'every page the model was shown is marked reviewed',
    )
  })
})
