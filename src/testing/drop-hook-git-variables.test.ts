import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { dropHookGitVariables } from './drop-hook-git-variables.ts'
import { git } from './git.ts'
import { initGitRepo } from './init-git-repo.ts'
import { temporaryDir } from './temporary-dir.ts'

describe('dropHookGitVariables', () => {
  it('makes git -C reach the named repository again', () => {
    const hooked = temporaryDir('clips-hooked-')
    const fixture = temporaryDir('clips-fixture-')
    initGitRepo(hooked)
    initGitRepo(fixture)
    git(fixture, 'config', 'clips.which', 'fixture')
    git(hooked, 'config', 'clips.which', 'hooked')
    const env = { ...process.env, GIT_DIR: `${hooked}/.git`, KEPT: '1' }
    const which = (): string =>
      execFileSync('git', ['-C', fixture, 'config', 'clips.which'], {
        encoding: 'utf8',
        env,
      }).trim()

    expect(which()).toBe('hooked')
    dropHookGitVariables(env)
    expect(which()).toBe('fixture')
    expect(env.KEPT).toBe('1')
  })
})
