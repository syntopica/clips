import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { git } from '../testing/git.ts'
import { installHook } from '../testing/install-hook.ts'
import { repositoryWithOrigin } from './ingest-test-repository-with-origin.ts'
import { resumeApprovedBranch } from './resume-approved-branch.ts'

const ID = '01KYFX6NFRDVW03ZFJXQ6W1VVG'

it('reports a push that landed without an answer as published', async () => {
  const { clone, origin } = repositoryWithOrigin('resume', { 'a.md': 'a\n' })
  git(clone, 'checkout', '-qb', `ingest/${ID}`)
  writeFileSync(join(clone, 'b.md'), 'b\n')
  git(clone, 'add', 'b.md')
  git(clone, 'commit', '-qm', 'reviewed')
  const tip = git(clone, 'rev-parse', 'HEAD')
  git(clone, 'checkout', '-q', 'main')
  installHook(
    clone,
    'pre-push',
    `git -c core.hooksPath=/dev/null push -q origin ${tip}:refs/heads/main; exit 1`,
  )

  await expect(
    resumeApprovedBranch(clone, `ingest/${ID}`, ID, tip),
  ).resolves.toBe(`recovered ingest/${ID}: publication resumed`)
  expect(git(origin, 'rev-parse', 'main')).toBe(tip)
})
