import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { remapBrainCommits } from './remap-brain-commits.ts'

it('rewrites only the commits whose replacement exists', async () => {
  const brain = temporaryDir('clips-remap-brain-')
  const git = (...args: string[]): string =>
    execFileSync('git', ['-C', brain, ...args], { encoding: 'utf8' }).trim()
  git('init', '-q')
  git(
    '-c',
    'user.name=Test',
    '-c',
    'user.email=test@example.com',
    'commit',
    '-qm',
    'x',
    '--allow-empty',
  )
  const live = git('rev-parse', 'HEAD')
  const [moved, dropped] = ['a'.repeat(40), 'b'.repeat(40)]
  writeTestFiles(brain, {
    '.git/filter-repo/commit-map': `old new\n${moved} ${live}\n${dropped} ${'0'.repeat(40)}\n`,
  })
  const archive = temporaryDir('clips-remap-archive-')
  const state = (name: string): string =>
    join('clips', 'processed', '2026', name, 'state.json')
  writeTestFiles(archive, {
    [state('moved')]: JSON.stringify({ brainCommit: moved }),
    [state('dropped')]: JSON.stringify({ brainCommit: dropped }),
    [state('live')]: JSON.stringify({ brainCommit: live }),
  })
  const recorded = (name: string): string =>
    readFileSync(join(archive, state(name)), 'utf8')

  await remapBrainCommits(brain, archive, true, Infinity)
  expect(recorded('moved')).toContain(moved)

  const counts = await remapBrainCommits(brain, archive, false, Infinity)
  expect(Object.fromEntries(counts)).toEqual({
    remapped: 1,
    unresolvable: 1,
    live: 1,
  })
  expect(recorded('moved')).toContain(live)
  expect(recorded('dropped')).toContain(dropped)
})
