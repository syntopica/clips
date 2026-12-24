import { currentBranch } from '../git/current-branch.ts'
import { fastForward } from '../git/fast-forward.ts'
import { fetchOrigin } from '../git/fetch-origin.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGit } from '../git/run-git.ts'

/** Push the clips repository's main, and when the remote advanced re-fetch,
 * rewind the local commit, fast-forward, and let the caller re-apply the
 * deterministic move - at most twice (SPEC:429-433). The rewind is safe
 * for the caller's commit because that operation is deterministic and
 * idempotent. Other sessions share this checkout and a push can take minutes,
 * so `--keep` leaves their uncommitted edits alone, and a commit or a branch
 * switch one of them made meanwhile stops the rewind instead of being the one
 * undone. A checkout already off main pushes nothing.
 * Returns true when pushed; false means the caller should re-apply and call
 * again. */
export const pushClipsRepository = async (
  clipsRepository: string,
): Promise<boolean> => {
  const branch = await currentBranch(clipsRepository)
  if (branch !== 'main')
    throw new Error(
      `${clipsRepository} is on ${branch}, not main; nothing was pushed`,
    )
  const pushed = await resolveCommit(clipsRepository, 'refs/heads/main')
  const push = await runGit(clipsRepository, [
    'push',
    'origin',
    `${pushed}:refs/heads/main`,
  ])
  if (push.exitCode === 0) return true
  if (
    (await currentBranch(clipsRepository)) !== 'main' ||
    (await resolveCommit(clipsRepository, 'HEAD')) !== pushed
  )
    throw new Error(
      `push of ${pushed} rejected and ${clipsRepository} moved to another branch or commit meanwhile; ` +
        `rebase and push by hand: ${push.stderr.trim()}`,
    )
  const reset = await runGit(clipsRepository, ['reset', '--keep', 'HEAD~1'])
  if (reset.exitCode !== 0)
    throw new Error(
      `push rejected and the local commit cannot be rewound: ${reset.stderr.trim()}`,
    )
  await fetchOrigin(clipsRepository)
  await fastForward(clipsRepository, 'origin/main')
  return false
}
