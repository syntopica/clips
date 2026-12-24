import { expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { pageAtimes } from './page-atimes.ts'

it('lists the index and every page, in a subfolder too', async () => {
  const worktree = temporaryDir('clips-atimes-')
  writeTestFiles(worktree, {
    'index.md': '# Index\n',
    'topics/a.md': '# A\n',
    'topics/deeper/b.md': '# B\n',
    'topics/data.json': '{}\n',
  })

  expect([...(await pageAtimes(worktree)).keys()]).toEqual([
    'index.md',
    'topics/a.md',
    'topics/deeper/b.md',
  ])
})
