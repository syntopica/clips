import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { captureStderr } from '../testing/capture-stderr.ts'
import { git } from '../testing/git.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { brainWithArchive } from './pull-test-brain-with-archive.ts'
import { clipInto } from './pull-test-clip-into.ts'
import { PULL_TEST_CLIP as CLIP } from './pull-test-clip.ts'
import { inboxFixture } from './pull-test-inbox-fixture.ts'
import { pull } from './pull.ts'

const runPull = async (
  ...args: Parameters<typeof pull>
): Promise<{ exitCode: number; stderr: string }> =>
  captureStderr(async () => pull(...args))

describe('pull, handing the inbox to the archive', () => {
  it('copies a fresh pending clip into the archive, pushes it, then empties the inbox', async () => {
    const { brain, archive } = brainWithArchive()
    const { origin, clone, clipper } = inboxFixture()
    clipInto(clipper, CLIP, '01K0000A')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(existsSync(join(archive, CLIP, 'index.md'))).toBe(true)
    expect(git(brain, 'log', '-1', '--format=%s')).toBe(
      'chore(clips): collect 1 clips from the inbox',
    )
    expect(git(brain, 'rev-parse', 'origin/main')).toBe(
      git(brain, 'rev-parse', 'HEAD'),
    )
    expect(git(clone, 'log', '-1', '--format=%s')).toBe(
      'chore(inbox): hand 1 clips to the archive',
    )
    expect(git(origin, 'ls-tree', '-r', '--name-only', 'main')).toBe(
      'README.md',
    )
  })

  it('clones the inbox on a first-ever run', async () => {
    // A fresh clone has no local identity for the hand-over commit; the
    // instance's global git configuration supplies one, and here the
    // environment stands in for it.
    for (const role of ['AUTHOR', 'COMMITTER']) {
      vi.stubEnv(`GIT_${role}_NAME`, 'Test')
      vi.stubEnv(`GIT_${role}_EMAIL`, 'test@example.com')
    }
    const { brain, archive } = brainWithArchive()
    const { origin, clipper } = inboxFixture()
    clipInto(clipper, CLIP, '01K0000A')
    const inbox = join(temporaryDir('clips-inbox-fresh-'), 'inbox')

    expect(await pull(brain, archive, inbox, `file://${origin}`)).toBe(
      EXIT_CODE.success,
    )
    expect(existsSync(join(archive, CLIP, 'metadata.json'))).toBe(true)
    expect(git(inbox, 'ls-tree', '-r', '--name-only', 'HEAD')).toBe('README.md')
  })

  it('removes without copying a clip the archive already holds in another bucket', async () => {
    const { brain, archive } = brainWithArchive()
    const { clone, clipper } = inboxFixture()
    clipInto(clipper, CLIP, '01K0000A')
    const processed = CLIP.replace('clips/pending/', 'clips/processed/')
    mkdirSync(join(archive, processed), { recursive: true })
    writeFileSync(join(archive, processed, 'index.md'), '# done\n')
    writeFileSync(join(archive, processed, 'metadata.json'), '{}\n')
    git(brain, 'add', '.')
    git(brain, 'commit', '-qm', 'processed already')
    git(brain, 'push', '-q', 'origin', 'main')
    const before = git(brain, 'rev-parse', 'HEAD')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(existsSync(join(archive, CLIP))).toBe(false)
    expect(git(brain, 'rev-parse', 'HEAD')).toBe(before)
    expect(git(clone, 'ls-tree', '-r', '--name-only', 'HEAD')).toBe('README.md')
  })

  it('is a no-op on an empty inbox', async () => {
    const { brain, archive } = brainWithArchive()
    const { clone } = inboxFixture()
    const before = git(brain, 'rev-parse', 'HEAD')
    const inboxBefore = git(clone, 'rev-parse', 'HEAD')
    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)
    expect(git(brain, 'rev-parse', 'HEAD')).toBe(before)
    expect(git(clone, 'rev-parse', 'HEAD')).toBe(inboxBefore)
  })
})

describe('pull, failures that must not be conflated', () => {
  it('refuses an instance with no inbox configured', async () => {
    const { brain, archive } = brainWithArchive()
    const { exitCode, stderr } = await runPull(brain, archive, null)
    expect(exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toMatch(/clips\.inbox is not configured/)
  })

  it('refuses to touch an inbox clone whose history was rewritten', async () => {
    const { brain, archive } = brainWithArchive()
    const { clone, clipper } = inboxFixture()
    writeFileSync(join(clipper, 'README.md'), 'rewritten\n')
    git(clipper, 'commit', '-aqm', 'rewritten')
    git(clipper, 'push', '-q', '--force', 'origin', 'main')
    writeFileSync(join(clone, 'local.md'), 'local\n')
    git(clone, 'add', '.')
    git(clone, 'commit', '-qm', 'local')
    const before = git(clone, 'rev-parse', 'HEAD')
    const { exitCode, stderr } = await runPull(brain, archive, clone)
    expect(exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toMatch(/history was rewritten/)
    expect(git(clone, 'rev-parse', 'HEAD')).toBe(before)
  })

  it('commits nothing while the archive is on another branch', async () => {
    const { brain, archive } = brainWithArchive()
    const { clone, clipper } = inboxFixture()
    clipInto(clipper, CLIP, '01K0000A')
    git(brain, 'switch', '-qc', 'side')
    const before = git(brain, 'rev-parse', 'HEAD')
    const { exitCode, stderr } = await runPull(brain, archive, clone)
    expect(exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toContain('is on side, not main')
    expect(git(brain, 'rev-parse', 'side')).toBe(before)
    expect(existsSync(join(archive, CLIP))).toBe(false)
    expect(existsSync(join(clone, CLIP))).toBe(true)
  })

  it('names a dirty inbox working tree as such', async () => {
    const { brain, archive } = brainWithArchive()
    const { clone } = inboxFixture()
    writeFileSync(join(clone, 'README.md'), 'edited by hand\n')
    const { exitCode, stderr } = await runPull(brain, archive, clone)
    expect(exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).toMatch(/uncommitted changes/)
  })

  it('reports a failed clone as an exit code, not an unhandled rejection', async () => {
    const { brain, archive } = brainWithArchive()
    const inbox = join(temporaryDir('clips-inbox-missing-'), 'inbox')
    const { exitCode, stderr } = await runPull(
      brain,
      archive,
      inbox,
      'file:///nowhere/at/all',
    )
    expect(exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(stderr).not.toMatch(/ERR_UNHANDLED_REJECTION/)
    expect(stderr.trim()).not.toBe('')
  })
})
