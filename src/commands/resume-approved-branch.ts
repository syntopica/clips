import { fastForward } from '../git/fast-forward.ts'
import { fetchOrigin } from '../git/fetch-origin.ts'
import { runGit } from '../git/run-git.ts'
import { clearApprovedPublish } from '../publish/clear-approved-publish.ts'

/** Push an approved ingest branch a stopped run never published, and return
 * its report line.
 *
 * The local main follows, as it does after any publication. Left behind, it
 * made this run miss the ledger it had just pushed and the preflight of every
 * later run refuse to start. */
export const resumeApprovedBranch = async (
  brainRepository: string,
  branch: string,
  clipId: string,
  tip: string,
): Promise<string> => {
  const push = await runGit(brainRepository, [
    'push',
    'origin',
    `${tip}:refs/heads/main`,
  ])
  if (push.exitCode !== 0)
    return `${branch}: publication retry failed, run ingest again (${push.stderr.trim()})`
  await clearApprovedPublish(brainRepository, clipId)
  try {
    await fetchOrigin(brainRepository)
    await fastForward(brainRepository, 'origin/main')
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    return `recovered ${branch}: publication resumed, but the local main did not follow; pull before the next run (${reason})`
  }
  return `recovered ${branch}: publication resumed`
}
