import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'

import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { claimRefFailure } from './claim-ref-failure.ts'

it('lists the appended source in a numbered Sources section', async () => {
  const worktree = temporaryDir('clips-claim-ref-')
  const page = join(worktree, 'topics/page.md')
  await mkdir(join(worktree, 'topics'))
  await writeFile(
    page,
    `---
sources:
  - https://example.com/a
  - https://example.com/b
---

An old claim [S1]. A new claim [SNEW].

## Sources

- S1 — https://example.com/a
`,
  )
  expect(await claimRefFailure(worktree, 'topics/page.md')).toBeNull()
  const text = await readFile(page, 'utf8')
  expect(text).toContain('A new claim [S2].')
  expect(text).toMatch(/example\.com\/a\n- S2 — https:\/\/example\.com\/b\n$/u)
})

it('refuses [SNEW] on a page whose list did not change', async () => {
  const worktree = temporaryDir('clips-claim-ref-')
  const page = '---\nsources:\n  - https://a.example\n---\n\nOld [S1].\n'
  initGitRepo(worktree)
  writeTestFiles(worktree, { 'topics/page.md': page })
  git(worktree, 'add', '.')
  git(worktree, 'commit', '-qm', 'page')
  writeTestFiles(worktree, { 'topics/page.md': `${page}New [SNEW].\n` })

  expect(await claimRefFailure(worktree, 'topics/page.md')).toContain(
    '[SNEW] names a source the page never added',
  )
})
