import { execFileSync } from 'node:child_process'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { git } from '../testing/git.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import type { PullTestInbox } from './pull-test-inbox.ts'

/** An inbox origin with one clipper commit, and a clone of it the way the
 * instance would hold one. `clipper` stands in for the browser extension,
 * which commits through the GitHub API and never sees the clone. */
export const inboxFixture = (): PullTestInbox => {
  const origin = temporaryDir('clips-inbox-origin-')
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin])
  const clipper = temporaryDir('clips-clipper-')
  execFileSync('git', ['clone', '-q', origin, clipper])
  git(clipper, 'config', 'user.email', 'test@example.com')
  git(clipper, 'config', 'user.name', 'Test')
  writeFileSync(join(clipper, 'README.md'), '# inbox\n')
  git(clipper, 'add', '.')
  git(clipper, 'commit', '-qm', 'inbox')
  git(clipper, 'push', '-q', '-u', 'origin', 'main')
  const clone = temporaryDir('clips-inbox-clone-')
  rmSync(clone, { recursive: true, force: true })
  execFileSync('git', ['clone', '-q', origin, clone])
  git(clone, 'config', 'user.email', 'test@example.com')
  git(clone, 'config', 'user.name', 'Test')
  return { origin, clone, clipper }
}
