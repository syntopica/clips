import { isAncestor } from './is-ancestor.ts'
import { refExists } from './ref-exists.ts'
import { runGit } from './run-git.ts'

/** Pushes one commit to origin's main and returns null once origin/main has
 * it, or what git said when it has not. After a failure origin is fetched
 * first: a push can land and still fail when the connection drops before the
 * answer, and the caller has to compare with where origin/main is now. */
export const pushCommitToMain = async (
  repository: string,
  commit: string,
): Promise<string | null> => {
  const push = await runGit(repository, [
    'push',
    'origin',
    `${commit}:refs/heads/main`,
  ])
  if (push.exitCode === 0) return null
  const fetch = await runGit(repository, ['fetch', '--prune', 'origin'])
  if (
    (await refExists(repository, 'origin/main')) &&
    (await isAncestor(repository, commit, 'origin/main'))
  )
    return null
  return fetch.exitCode === 0
    ? push.stderr.trim()
    : `${push.stderr.trim()}\n${fetch.stderr.trim()}`
}
