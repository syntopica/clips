import { currentBranch } from '../git/current-branch.ts'
import { isAncestor } from '../git/is-ancestor.ts'
import { refExists } from '../git/ref-exists.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGit } from '../git/run-git.ts'

/** Moves main from a commit whose push lost to a newer origin/main onto that
 * origin/main, or throws with the commit kept.
 *
 * Only that race is undone. A hook, the credentials or the network can fail a
 * push too, and there the commit is the only record of finished work. Other
 * sessions share the checkout, so a commit or a branch switch one of them made
 * meanwhile, or an unpublished commit below this one, also stops it. One
 * `reset --keep` does the move: it refuses as a whole when an uncommitted edit
 * overlaps what origin/main brings. */
export const rewindRejectedCommit = async (
  repository: string,
  commit: string,
  rejection: string,
): Promise<void> => {
  const target = 'origin/main'
  const kept = (reason: string): Error =>
    new Error(
      `push of ${commit} from ${repository} failed and ${reason}; ` +
        `the commit is kept, push it by hand: ${rejection}`,
    )
  if (
    (await currentBranch(repository)) !== 'main' ||
    (await resolveCommit(repository, 'HEAD')) !== commit
  )
    throw kept('the checkout moved to another branch or commit meanwhile')
  if (
    !(await refExists(repository, target)) ||
    (await isAncestor(repository, target, commit))
  )
    throw kept('origin/main did not move')
  if (!(await isAncestor(repository, `${commit}~1`, target)))
    throw kept('there is another unpublished commit below it')
  const reset = await runGit(repository, ['reset', '--keep', target])
  if (reset.exitCode !== 0)
    throw kept(`main cannot follow origin/main (${reset.stderr.trim()})`)
}
