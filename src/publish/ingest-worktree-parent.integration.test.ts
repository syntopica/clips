import {
  existsSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { createIngestWorktree } from './create-ingest-worktree.ts'
import { removeIngestWorktree } from './remove-ingest-worktree.ts'

const CLIP = '01M097NSDE2AS0S4N9YY2WXHFP'
let root = ''
let brain = ''

const leftovers = (): string[] =>
  readdirSync(root).filter((name) => name.startsWith('brain-ingest-'))

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'clips-parent-'))
  brain = mkdtempSync(join(root, 'brain-'))
  // Everything the engine makes lands under `root`, so other runs on this
  // machine cannot change what the test counts.
  vi.stubEnv('TMPDIR', root)
  initGitRepo(brain)
  writeFileSync(join(brain, 'page.md'), 'base\n')
  git(brain, 'add', '.')
  git(brain, 'commit', '-qm', 'base')
})

afterEach(() => {
  vi.unstubAllEnvs()
  rmSync(root, { recursive: true, force: true })
})

describe('the temp directory around an ingest worktree', () => {
  it('goes with a clean checkout', async () => {
    const worktree = await createIngestWorktree(brain, CLIP, 'HEAD')
    expect(leftovers()).toHaveLength(1)

    expect(await removeIngestWorktree(brain, CLIP, worktree)).toBeNull()
    expect(leftovers()).toEqual([])
  })

  it('goes with a checkout whose draft was saved', async () => {
    const worktree = await createIngestWorktree(brain, CLIP, 'HEAD')
    writeFileSync(join(worktree, 'page.md'), 'draft\n')

    await removeIngestWorktree(brain, CLIP, worktree)
    expect(leftovers()).toEqual([])
  })

  it('is not left by a worktree git refused to add', async () => {
    git(brain, 'branch', `ingest/${CLIP}`)

    await expect(createIngestWorktree(brain, CLIP, 'HEAD')).rejects.toThrow()
    expect(leftovers()).toEqual([])
  })

  it('stays when it holds anything else', async () => {
    const worktree = await createIngestWorktree(brain, CLIP, 'HEAD')
    const other = join(dirname(worktree), 'notes.md')
    writeFileSync(other, 'mine\n')

    await removeIngestWorktree(brain, CLIP, worktree)
    expect(existsSync(worktree)).toBe(false)
    expect(existsSync(other)).toBe(true)
  })
})
