import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { advanceOrigin } from '../commands/ingest-test-advance-origin.ts'
import { repositoryWithOrigin } from '../commands/ingest-test-repository-with-origin.ts'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import { pushClipsRepository } from './push-clips-repository.ts'

/** Which failed pushes may undo the local commit: only one that lost to a newer
 * origin/main, and only when that commit is the caller's alone. */
describe('pushClipsRepository keeps the commit', () => {
  let root: string
  let origin: string
  let commit: string

  const commitFile = (name: string): string => {
    writeFileSync(join(root, name), `${name}\n`)
    git(root, 'add', name)
    git(root, 'commit', '-qm', name)
    return git(root, 'rev-parse', 'HEAD')
  }

  beforeEach(() => {
    const fixture = repositoryWithOrigin('push-kept', { 'page.md': 'page\n' })
    root = fixture.clone
    origin = fixture.origin
    commit = commitFile('move.md')
  })

  it('when a hook refuses the push, and says what the hook said', async () => {
    installHook(root, 'pre-push', 'echo "tests are red" >&2; exit 1')

    await expect(pushClipsRepository(root)).rejects.toThrow('tests are red')

    expect(git(root, 'rev-parse', 'HEAD')).toBe(commit)
  })

  it('when the remote cannot be reached', async () => {
    git(root, 'remote', 'set-url', 'origin', join(root, 'missing.git'))

    await expect(pushClipsRepository(root)).rejects.toThrow('missing.git')

    expect(git(root, 'rev-parse', 'HEAD')).toBe(commit)
  })

  it('when an unpublished commit of another session is under it', async () => {
    const second = commitFile('second.md')
    advanceOrigin(origin, { 'elsewhere.md': 'new\n' })

    await expect(pushClipsRepository(root)).rejects.toThrow('kept')

    expect(git(root, 'rev-parse', 'HEAD')).toBe(second)
  })

  it('when an uncommitted edit overlaps what origin/main brings', async () => {
    writeFileSync(join(root, 'page.md'), 'edited by another session\n')
    advanceOrigin(origin, { 'page.md': 'new\n' })

    await expect(pushClipsRepository(root)).rejects.toThrow('kept')

    expect(git(root, 'rev-parse', 'HEAD')).toBe(commit)
    expect(readFileSync(join(root, 'page.md'), 'utf8')).toBe(
      'edited by another session\n',
    )
  })

  it('and reports it as pushed when only the answer was lost', async () => {
    installHook(
      root,
      'pre-push',
      `git push -q --no-verify origin HEAD:refs/heads/main; exit 1`,
    )

    await expect(pushClipsRepository(root)).resolves.toBe(true)

    expect(git(origin, 'rev-parse', 'main')).toBe(commit)
    expect(git(root, 'rev-parse', 'HEAD')).toBe(commit)
  })
})
