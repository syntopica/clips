import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { moveClip } from './move-clip.ts'
import { pushClipsRepository } from './push-clips-repository.ts'

const CLIP = 'clips/pending/2026/07/clip-a'
const MOVED = 'clips/processed/2026/07/clip-a'
const EDIT = 'edited by another session\n'

/** A shared checkout whose clip move is committed, and whose origin gained a
 * commit from elsewhere, so the next push is refused. */
const checkoutBehindOrigin = async (): Promise<string> => {
  const base = temporaryDir('push-clips-')
  const root = join(base, 'checkout')
  const other = join(base, 'other')
  mkdirSync(join(root, CLIP), { recursive: true })
  initGitRepo(root)
  writeFileSync(join(root, CLIP, 'state.json'), '{"status":"pending"}\n')
  writeFileSync(join(root, 'page.md'), 'page\n')
  writeFileSync(join(root, 'staged.md'), 'staged\n')
  git(root, 'add', '.')
  git(root, 'commit', '-qm', 'init')
  git(base, 'init', '-q', '--bare', '-b', 'main', 'origin.git')
  git(root, 'remote', 'add', 'origin', join(base, 'origin.git'))
  git(root, 'push', '-q', '-u', 'origin', 'main')
  git(base, 'clone', '-q', 'origin.git', 'other')
  git(other, 'config', 'user.email', 'other@example.com')
  git(other, 'config', 'user.name', 'Other')
  writeFileSync(join(other, 'elsewhere.md'), 'new\n')
  git(other, 'add', '.')
  git(other, 'commit', '-qm', 'elsewhere')
  git(other, 'push', '-q', 'origin', 'main')

  writeFileSync(join(root, 'page.md'), EDIT)
  writeFileSync(join(root, 'staged.md'), EDIT)
  git(root, 'add', 'staged.md')
  await moveClip({
    clipsRepository: root,
    clipDirectory: join(root, CLIP),
    sourceBucket: 'pending',
    destinationBucket: 'processed',
    state: '{"status":"processed"}\n',
    subject: 'chore(clips): move',
  })
  return root
}

describe('pushClipsRepository', () => {
  it('commits only the clip move, not what another session staged', async () => {
    const root = await checkoutBehindOrigin()
    expect(
      git(root, 'show', '--format=', '--name-only', '--no-renames', 'HEAD'),
    ).toBe(`${CLIP}/state.json\n${MOVED}/state.json`)
    expect(git(root, 'diff', '--cached', '--name-only')).toBe('staged.md')
  })

  it('keeps the uncommitted edits of other sessions when it rewinds', async () => {
    const root = await checkoutBehindOrigin()

    await expect(pushClipsRepository(root)).resolves.toBe(false)

    expect(readFileSync(join(root, 'page.md'), 'utf8')).toBe(EDIT)
    expect(readFileSync(join(root, 'staged.md'), 'utf8')).toBe(EDIT)
    expect(readFileSync(join(root, CLIP, 'state.json'), 'utf8')).toContain(
      'pending',
    )
    expect(git(root, 'log', '-1', '--format=%s')).toBe('elsewhere')
  })

  it('leaves a commit another session made during the push', async () => {
    const root = await checkoutBehindOrigin()
    const hooks = join(root, '.git', 'test-hooks')
    mkdirSync(hooks)
    writeFileSync(
      join(hooks, 'pre-push'),
      '#!/bin/sh\ngit commit -qm "from another session" -- staged.md\nexit 1\n',
      { mode: 0o755 },
    )
    git(root, 'config', 'core.hooksPath', hooks)

    await expect(pushClipsRepository(root)).rejects.toThrow(
      'moved to another branch or commit',
    )

    expect(git(root, 'log', '-2', '--format=%s')).toBe(
      'from another session\nchore(clips): move',
    )
  })

  it('publishes nothing from a branch another session checked out', async () => {
    const root = await checkoutBehindOrigin()
    git(root, 'switch', '-qc', 'feature')
    const before = git(root, 'ls-remote', 'origin')

    await expect(pushClipsRepository(root)).rejects.toThrow('not main')

    expect(git(root, 'ls-remote', 'origin')).toBe(before)
  })
})
