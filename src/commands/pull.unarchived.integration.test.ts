import { chmodSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { captureStderr } from '../testing/capture-stderr.ts'
import { git } from '../testing/git.ts'
import { brainWithArchive } from './pull-test-brain-with-archive.ts'
import { clipInto } from './pull-test-clip-into.ts'
import { PULL_TEST_CLIP as CLIP } from './pull-test-clip.ts'
import { inboxFixture } from './pull-test-inbox-fixture.ts'
import { pull } from './pull.ts'

const INDEX = 'index.md'

describe('pull keeps a clip the archive origin does not have whole', () => {
  let brain: string
  let archive: string
  let clone: string
  let origin: string

  beforeEach(() => {
    ;({ brain, archive } = brainWithArchive())
    const inbox = inboxFixture()
    ;({ clone, origin } = inbox)
    clipInto(inbox.clipper, CLIP, '01K0000A')
  })

  const inboxFiles = (): string =>
    git(origin, 'ls-tree', '-r', '--name-only', 'main')

  const archivedText = (): string =>
    git(brain, 'show', `origin/main:clips/${CLIP}/${INDEX}`)

  it('collects on the next run the clip whose archive commit a hook refused', async () => {
    const hook = join(brain, '.git', 'hooks', 'pre-commit')
    mkdirSync(join(hook, '..'), { recursive: true })
    writeFileSync(hook, '#!/bin/sh\nexit 1\n')
    chmodSync(hook, 0o755)
    const refused = await captureStderr(async () => pull(brain, archive, clone))
    expect(refused.exitCode).toBe(EXIT_CODE.fatalLocal)
    expect(inboxFiles()).toContain(INDEX)
    expect(git(brain, 'diff', '--cached', '--name-only')).toContain(INDEX)

    rmSync(hook)
    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(archivedText()).toBe('# page')
    expect(inboxFiles()).toBe('README.md')
  })

  it('passes over a folder in which only a file of this machine is left', async () => {
    const leftover = join(clone, 'clips', 'pending', '2026', '07', 'gone')
    mkdirSync(leftover, { recursive: true })
    writeFileSync(join(clone, '.git', 'info', 'exclude'), '.DS_Store\n')
    writeFileSync(join(leftover, '.DS_Store'), '')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(archivedText()).toBe('# page')
    expect(inboxFiles()).toBe('README.md')
  })

  it('hands over a file the archive has a rule to ignore', async () => {
    writeFileSync(join(brain, '.git', 'info', 'exclude'), 'index.md\n')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(archivedText()).toBe('# page')
  })

  it('writes again over a copy that stopped part-way', async () => {
    mkdirSync(join(archive, CLIP), { recursive: true })
    writeFileSync(join(archive, CLIP, INDEX), '# p')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(archivedText()).toBe('# page')
    expect(inboxFiles()).toBe('README.md')
  })

  it('repairs a shortened copy that was already pushed', async () => {
    clipInto(brain, `clips/${CLIP}`, '01K0000A')
    writeFileSync(join(archive, CLIP, INDEX), '# p')
    git(brain, 'commit', '-qam', 'half a clip')
    git(brain, 'push', '-q', 'origin', 'main')

    expect(await pull(brain, archive, clone)).toBe(EXIT_CODE.success)

    expect(archivedText()).toBe('# page')
  })

  it.each([
    ['committed it without pushing', CLIP],
    ['not on its origin/main', CLIP.replace('/pending/', '/processed/')],
  ])('holds a clip when the archive %s', async (reason, path) => {
    mkdirSync(join(archive, path), { recursive: true })
    writeFileSync(join(archive, path, INDEX), '# page\n')
    git(brain, 'add', '.')
    git(brain, 'commit', '-qm', 'local only')

    const { exitCode, stderr } = await captureStderr(async () =>
      pull(brain, archive, clone),
    )

    expect(exitCode).toBe(EXIT_CODE.clipsStopped)
    expect(stderr).toContain(reason)
    expect(inboxFiles()).toContain(INDEX)
  })
})
