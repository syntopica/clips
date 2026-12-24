import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, it } from 'vitest'

import { temporaryDir } from '../testing/temporary-dir.ts'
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
