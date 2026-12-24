import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { advanceOrigin } from '../commands/ingest-test-advance-origin.ts'
import { repositoryWithOrigin } from '../commands/ingest-test-repository-with-origin.ts'
import { recoverIngestBranches } from '../commands/recover-ingest-branches.ts'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { approveCommit } from './approve-commit.ts'
import { publishBranch } from './publish-branch.ts'

const CLIP = '01M097NSDE2AS0S4N9YY2WXHFP'
const BRANCH = `ingest/${CLIP}`
const ORIGINAL = `${BRANCH}-orig`
const REFUSE = 'echo "no route" >&2; exit 1'

describe('publishBranch', () => {
  let brain: string
  let origin: string
  let worktree: string
  let commit: string

  const branches = (): string =>
    git(brain, 'branch', '--list', '--format=%(refname:short)', 'ingest/*')

  const publish = async (): Promise<string> =>
    publishBranch(brain, worktree, CLIP, commit)

  beforeEach(async () => {
    const fixture = repositoryWithOrigin('publish', { 'index.md': 'index\n' })
    brain = fixture.clone
    origin = fixture.origin
    worktree = join(temporaryDir('publish-worktree-'), CLIP)
    git(brain, 'worktree', 'add', '-q', '-b', BRANCH, worktree)
    writeTestFiles(worktree, {
      'topics/a.md': 'page\n',
      [`.ingest/clips/${CLIP}.json`]: '{"clip":true}\n',
    })
    git(worktree, 'add', '-f', '.')
    git(worktree, 'commit', '-qm', 'docs(brain): ingest')
    commit = git(worktree, 'rev-parse', 'HEAD')
    await approveCommit(brain, CLIP, commit)
  })

  it('takes a push that landed without an answer as published', async () => {
    installHook(
      brain,
      'pre-push',
      `git push -q --no-verify origin ${commit}:refs/heads/main; exit 1`,
    )

    expect(await publish()).toBe(commit)

    expect(git(origin, 'rev-parse', 'main')).toBe(commit)
    expect(branches()).toBe(BRANCH)
  })

  it('keeps no second branch when origin/main never moved', async () => {
    installHook(brain, 'pre-push', REFUSE)

    await expect(publish()).rejects.toThrow('no route')

    expect(branches()).toBe(BRANCH)
    expect(git(brain, 'rev-parse', BRANCH)).toBe(commit)
  })

  it('leaves a backup that recovery removes once the clip is published', async () => {
    advanceOrigin(origin, { 'topics/b.md': 'new\n' })
    installHook(brain, 'pre-push', REFUSE)
    await expect(publish()).rejects.toThrow('rejected twice')
    expect(branches()).toBe(`${BRANCH}\n${ORIGINAL}`)
    installHook(brain, 'pre-push', 'exit 0')

    const report = (await recoverIngestBranches(brain)).join('\n')

    expect(git(origin, 'show', 'main:topics/a.md')).toBe('page')
    expect(report).toContain('publication resumed')
    expect(report).not.toContain('resolve by hand')
    expect(branches()).not.toContain(ORIGINAL)
  })

  it('leaves a backup alone while its clip is unpublished', async () => {
    advanceOrigin(origin, { 'topics/a.md': 'conflict\n' })
    await expect(publish()).rejects.toThrow('conflicts')
    // Someone's own branch, not a clip's backup.
    git(brain, 'branch', 'ingest/notes-orig', commit)

    const report = (await recoverIngestBranches(brain)).join('\n')

    expect(report).toContain(`${ORIGINAL}: diverged`)
    expect(git(brain, 'rev-parse', ORIGINAL)).toBe(commit)
  })

  it('retries over a leftover backup, which it moves aside', async () => {
    const leftover = git(brain, 'commit-tree', '-m', 'old', 'main^{tree}')
    git(brain, 'branch', ORIGINAL, leftover)
    advanceOrigin(origin, { 'topics/b.md': 'new\n' })

    expect(await publish()).toBe(git(origin, 'rev-parse', 'main'))

    expect(branches()).toBe(BRANCH)
    expect(
      git(
        brain,
        'for-each-ref',
        '--format=%(objectname)',
        'refs/archived-ingest-drafts',
      ),
    ).toBe(leftover)
  })

  it('keeps the original when the pick onto a moved origin/main conflicts', async () => {
    writeFileSync(join(brain, 'index.md'), 'edited by another session\n')
    advanceOrigin(origin, { 'topics/a.md': 'conflict\n' })

    await expect(publish()).rejects.toThrow(`kept on ${ORIGINAL}`)

    expect(git(worktree, 'status', '--short')).toBe('')
    expect(git(brain, 'status', '--short')).toBe('M index.md')
  })
})
