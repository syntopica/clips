import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { installHook } from '../testing/install-hook.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { resumeApprovedBranch } from './resume-approved-branch.ts'

const CLIP_ID = '01KYFX6NFRDVW03ZFJXQ6W1VVG'
const BRANCH = `ingest/${CLIP_ID}`

describe('resumeApprovedBranch', () => {
  let brain = ''
  let origin = ''
  let tip = ''

  const commit = (message: string): void => {
    git(brain, 'commit', '-q', '--allow-empty', '-m', message)
  }
  const resume = async (): Promise<string> =>
    resumeApprovedBranch(brain, BRANCH, CLIP_ID, tip)

  beforeEach(() => {
    origin = temporaryDir('clips-resume-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    brain = temporaryDir('clips-resume-brain-')
    initGitRepo(brain)
    git(brain, 'remote', 'add', 'origin', origin)
    commit('base')
    git(brain, 'push', '-q', 'origin', 'main')
    git(brain, 'switch', '-q', '-c', BRANCH)
    commit('approved')
    tip = git(brain, 'rev-parse', 'HEAD')
    git(brain, 'switch', '-q', 'main')
    git(brain, 'update-ref', `refs/approved-publishes/${CLIP_ID}`, tip)
  })

  it('publishes the branch and brings the local main along', async () => {
    expect(await resume()).toBe(`recovered ${BRANCH}: publication resumed`)
    expect(git(origin, 'rev-parse', 'main')).toBe(tip)
    expect(git(brain, 'rev-parse', 'main')).toBe(tip)
  })

  it('reports a push that landed without an answer as published', async () => {
    installHook(
      brain,
      'pre-push',
      `git -c core.hooksPath=/dev/null push -q origin ${tip}:refs/heads/main; exit 1`,
    )

    expect(await resume()).toBe(`recovered ${BRANCH}: publication resumed`)
    expect(git(origin, 'rev-parse', 'main')).toBe(tip)
  })

  it('says the local main is behind when the fetch after the push fails', async () => {
    git(brain, 'remote', 'set-url', '--push', 'origin', origin)
    git(brain, 'remote', 'set-url', 'origin', join(origin, 'missing'))

    expect(await resume()).toMatch(/publication resumed, but the local main/u)
    expect(git(origin, 'rev-parse', 'main')).toBe(tip)
  })

  it('keeps a local commit that stops the fast-forward, and says so', async () => {
    commit('local work')
    const local = git(brain, 'rev-parse', 'main')

    expect(await resume()).toMatch(/publication resumed, but the local main/u)
    expect(git(origin, 'rev-parse', 'main')).toBe(tip)
    expect(git(brain, 'rev-parse', 'main')).toBe(local)
  })

  it('keeps the approval when the push itself fails', async () => {
    git(brain, 'remote', 'set-url', 'origin', join(origin, 'missing'))

    expect(await resume()).toContain('publication retry failed')
    expect(git(brain, 'rev-parse', `refs/approved-publishes/${CLIP_ID}`)).toBe(
      tip,
    )
  })
})
