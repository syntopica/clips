import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { captureStderr } from '../testing/capture-stderr.ts'
import { git } from '../testing/git.ts'
import { clipMetadata } from './ingest-test-clip-metadata.ts'
import { CLIP_RELATIVE } from './ingest-test-clip-relative.ts'
import { pendingState } from './ingest-test-pending-state.ts'
import { repositoryWithOrigin } from './ingest-test-repository-with-origin.ts'
import { reconcile } from './reconcile.ts'

const CLIP_FILES = {
  // As the engine stores it, without the trailing slash the page's link has.
  'metadata.json': clipMetadata('public').replace(
    '"normalized_url":"https://example.com/"',
    '"normalized_url":"https://example.com"',
  ),
  'state.json': pendingState,
  'index.md': '# t\n',
}

// Not `origin/HEAD`: a fetch of git 2.48 or later creates it by itself.
const heads = (repository: string): string =>
  git(
    repository,
    'for-each-ref',
    '--format=%(refname) %(objectname)',
    'refs/heads',
    'refs/remotes/origin/main',
  )

describe('reconcile --cited checks both repositories before it writes', () => {
  let brain: string
  let clips: string

  beforeEach(() => {
    brain = repositoryWithOrigin('rec-brain', {
      'topics/a.md': '---\nsources:\n  - https://example.com/\n---\n\n# A\n',
      '.gitignore': '.ingest/lock/\n',
    }).clone
    clips = repositoryWithOrigin('rec-clips', { 'README.md': 'clips\n' }).clone
    mkdirSync(join(clips, CLIP_RELATIVE), { recursive: true })
    for (const [name, text] of Object.entries(CLIP_FILES))
      writeFileSync(join(clips, CLIP_RELATIVE, name), text)
  })

  const commitClip = (): void => {
    git(clips, 'add', '.')
    git(clips, 'commit', '-qm', 'clip')
    git(clips, 'push', '-q', 'origin', 'main')
  }

  const refusal = async (): Promise<{ exitCode: number; stderr: string }> => {
    const before = [heads(brain), heads(clips)]
    const result = await captureStderr(async () =>
      reconcile(brain, clips, { cited: true, dryRun: false }),
    )
    expect([heads(brain), heads(clips)]).toEqual(before)
    expect(git(brain, 'status', '--short')).toBe('')
    return result
  }

  it('refuses a clip that was never committed', async () => {
    const { exitCode, stderr } = await refusal()

    expect(exitCode).toBe(EXIT_CODE.repositoryNotReady)
    expect(stderr).toContain('uncommitted file(s) under clips/pending')
  })

  it('refuses a wiki on another branch', async () => {
    commitClip()
    git(brain, 'switch', '-q', '-c', 'elsewhere')

    const { exitCode, stderr } = await refusal()

    expect(exitCode).toBe(EXIT_CODE.repositoryNotReady)
    expect(stderr).toContain('is on elsewhere, expected main')
  })

  it('moves the clip once both are in order', async () => {
    commitClip()

    expect(await reconcile(brain, clips, { cited: true, dryRun: false })).toBe(
      EXIT_CODE.success,
    )

    expect(git(clips, 'ls-tree', '-r', '--name-only', 'origin/main')).toContain(
      CLIP_RELATIVE.replace('/pending/', '/processed/'),
    )
    expect(git(brain, 'ls-tree', '-r', '--name-only', 'origin/main')).toContain(
      '.ingest/',
    )
  })
})
