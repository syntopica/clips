import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { validateSynthesis } from './validate-synthesis.ts'
import { BRAIN } from './validate-worktree-fixture-brain-root.ts'
import { newBrain } from './validate-worktree-fixture-new-brain.ts'
import { PAGE_PATH } from './validate-worktree-fixture-page-path.ts'
import { PAGE } from './validate-worktree-fixture-page.ts'
import { write } from './validate-worktree-fixture-write.ts'

/** What the gate says about what `draft` left in a fresh worktree. */
const CLIP_URL = 'https://example.com/clip'

const verdict = async (draft: (root: string) => void): Promise<string> => {
  const root = newBrain()
  const base = git(root, 'rev-parse', 'HEAD').trim()
  draft(root)
  const result = await validateSynthesis(BRAIN, root, base, CLIP_URL)
  return result.ok ? 'ok' : result.failure.reason
}

describe('validateSynthesis on a draft its writer staged', () => {
  it('still refuses a new page nothing links to', async () => {
    const reason = await verdict((root) => {
      write(root, 'projects/alone.md', PAGE)
      git(root, 'add', '.')
    })
    expect(reason).toContain('no other page links to it')
  })

  it('accepts a page staged and then edited', async () => {
    const reason = await verdict((root) => {
      write(root, PAGE_PATH, PAGE)
      git(root, 'add', '.')
      write(root, PAGE_PATH, `${PAGE}\nMore.\n`)
    })
    expect(reason).toBe('ok')
  })

  it('still refuses a staged deletion', async () => {
    const reason = await verdict((root) => {
      git(root, 'rm', '-q', 'projects/hub.md')
    })
    expect(reason).toContain('unsupported change')
  })
})

describe('validateSynthesis on repeated headings and nested pages', () => {
  it('refuses a draft that drops one of two sections with one heading', async () => {
    const root = newBrain()
    const examples = '\n## Examples\n\nText.\n'
    write(root, PAGE_PATH, `${PAGE}${examples}\n## Other\n${examples}`)
    git(root, 'add', '.')
    git(root, 'commit', '-qm', 'page')
    write(root, PAGE_PATH, `${PAGE}${examples}\n## Other\n`)
    const base = git(root, 'rev-parse', 'HEAD').trim()
    expect(await validateSynthesis(BRAIN, root, base, CLIP_URL)).toMatchObject({
      failure: {
        reason: expect.stringContaining('removes 1 section(s)') as string,
      },
    })
  })

  it('counts a link from a page in a subfolder', async () => {
    const root = newBrain()
    write(root, 'projects/deeper/hub.md', '# Hub\n\n[[projects/new]]\n')
    git(root, 'add', '.')
    git(root, 'commit', '-qm', 'hub')
    write(root, 'projects/new.md', PAGE)
    const base = git(root, 'rev-parse', 'HEAD').trim()
    expect(await validateSynthesis(BRAIN, root, base, CLIP_URL)).toEqual({
      ok: true,
      paths: ['projects/new.md'],
    })
  })
})
