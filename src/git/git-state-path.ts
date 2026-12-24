import { isAbsolute, join } from 'node:path'
import { runGit } from './run-git.ts'

/** A path for this machine's own state about a repository, inside its git
 * directory: out of the working tree, where it would show in every status and
 * could be committed. The common directory, so a worktree and the main checkout
 * read the same file. Null when the path is not a git repository. */
export const gitStatePath = async (
  repository: string,
  name: string,
): Promise<string | null> => {
  const result = await runGit(repository, ['rev-parse', '--git-common-dir'])
  if (result.exitCode !== 0) return null
  const common = result.stdout.trim()
  return join(isAbsolute(common) ? common : join(repository, common), name)
}
