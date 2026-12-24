import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { validateSynthesis } from './validate-synthesis.ts'
import { BRAIN } from './validate-worktree-fixture-brain-root.ts'
import { newBrain } from './validate-worktree-fixture-new-brain.ts'
import { PAGE_PATH } from './validate-worktree-fixture-page-path.ts'
import { PAGE } from './validate-worktree-fixture-page.ts'
import { write } from './validate-worktree-fixture-write.ts'

const CLIP_URL = 'https://example.invalid/a?utm_source=mail'

/** A brain whose page already lists the clip first of two, and the draft. */
const updated = async (added: string) => {
  const root = newBrain()
  const page = PAGE.replace(
    'invalid/a\n',
    'invalid/a\n  - https://example.invalid/b\n',
  )
  write(root, PAGE_PATH, page)
  git(root, 'add', '.')
  git(root, 'commit', '-qm', 'page')
  write(root, PAGE_PATH, `${page}\n${added}\n`)
  const base = git(root, 'rev-parse', 'HEAD')
  const result = await validateSynthesis(BRAIN, root, base, CLIP_URL)
  return { result, text: readFileSync(join(root, PAGE_PATH), 'utf8') }
}

describe('validateSynthesis on a page that already lists the clip', () => {
  it('gives [SNEW] the number the clip has there', async () => {
    const { result, text } = await updated('A new claim [SNEW].')

    expect(result).toMatchObject({ ok: true })
    expect(text).toContain('A new claim [S1].')
  })

  it('leaves a quoted marker as it is', async () => {
    const added = 'Write `[SNEW]` for it.\n\n```text\nA claim [SNEW].\n```'
    const { result, text } = await updated(added)

    expect(result).toMatchObject({ ok: true })
    expect(text).toContain(added)
  })
})
