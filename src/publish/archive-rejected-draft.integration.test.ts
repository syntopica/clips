import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { initGitRepo } from '../testing/init-git-repo.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { archiveRejectedDraft } from './archive-rejected-draft.ts'

const CLIP = '01M44MEPY96GFNFBECRBWSFG70'
const BRANCH = `ingest/${CLIP}`

/** A repository whose branch sits at origin/main and whose draft is saved. */
const keptDraft = (): string => {
  const repository = temporaryDir('rejected-draft-')
  initGitRepo(repository)
  git(repository, 'commit', '-q', '--allow-empty', '-m', 'base')
  git(repository, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
  git(repository, 'branch', BRANCH)
  git(repository, 'commit', '-q', '--allow-empty', '-m', 'draft')
  git(repository, 'update-ref', `refs/ingest-drafts/${CLIP}`, 'HEAD')
  git(repository, 'reset', '-q', '--hard', 'refs/remotes/origin/main')
  return repository
}

const refs = (repository: string): string =>
  git(repository, 'for-each-ref', '--format=%(refname) %(objectname)')

describe('archiveRejectedDraft', () => {
  it('keeps the draft under an archive ref and frees the clip', async () => {
    const repository = keptDraft()
    const draft = git(
      repository,
      'rev-parse',
      `refs/ingest-drafts/${CLIP}`,
    ).trim()
    await archiveRejectedDraft(repository, CLIP)
    expect(refs(repository)).toContain(
      `refs/archived-ingest-drafts/${CLIP}-${draft.slice(0, 12)} ${draft}`,
    )
    expect(refs(repository)).not.toContain('refs/ingest-drafts/')
    expect(refs(repository)).not.toContain(BRANCH)
  })

  it.each([
    [
      'no draft was saved',
      (repository: string): void => {
        git(repository, 'update-ref', '-d', `refs/ingest-drafts/${CLIP}`)
      },
    ],
    [
      'a worktree still has the branch',
      (repository: string): void => {
        git(
          repository,
          'worktree',
          'add',
          '-q',
          join(repository, 'kept'),
          BRANCH,
        )
      },
    ],
    [
      'the branch has commits main lacks',
      (repository: string): void => {
        git(repository, 'branch', '-f', BRANCH, `refs/ingest-drafts/${CLIP}`)
      },
    ],
  ])('changes nothing when %s', async (_name, arrange) => {
    const repository = keptDraft()
    arrange(repository)
    const before = refs(repository)
    await archiveRejectedDraft(repository, CLIP)
    expect(refs(repository)).toBe(before)
  })
})
