import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { clipTestMetadata } from '../testing/clip-test-metadata.ts'
import { git } from '../testing/git.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'

/** A clips repository with a real bare origin, because requeue pushes. */
export const requeueStore = (failure: string): string => {
  const origin = temporaryDir('requeue-origin-')
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', origin])
  const store = temporaryDir('requeue-store-')
  execFileSync('git', ['init', '-q', '-b', 'main', store])
  git(store, 'config', 'user.email', 'test@example.com')
  git(store, 'config', 'user.name', 'Test')
  const directory = join(
    store,
    'clips/needs-claude/2026/07/2026-07-26-example-com-t-01kyfx6n',
  )
  mkdirSync(directory, { recursive: true })
  writeFileSync(
    join(directory, 'metadata.json'),
    JSON.stringify({
      ...clipTestMetadata,
      clip_id: '01KYFX6NFRDVW03ZFJXQ6W1VVG',
      title: 'Selection - Web APIs | MDN',
    }),
  )
  writeFileSync(
    join(directory, 'state.json'),
    JSON.stringify({
      status: 'needs-claude',
      updatedAt: '2026-07-26T19:07:35Z',
      failure,
      brainCommit: null,
    }),
  )
  writeFileSync(join(directory, 'index.md'), '# t\n')
  git(store, 'add', '.')
  git(store, 'commit', '-qm', 'init')
  git(store, 'remote', 'add', 'origin', origin)
  git(store, 'push', '-q', '-u', 'origin', 'main')
  return store
}
