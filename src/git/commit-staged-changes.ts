import { GitCommitFailedError } from './git-commit-failed-error.ts'
import { runGit } from './run-git.ts'

/** `paths` limits the commit to what the caller staged. Give it in any
 * checkout other sessions share: without it the commit takes the whole index,
 * and on 2026-12-22 a processed clip carried another session's page. */
export const commitStagedChanges = async (
  repository: string,
  message: string,
  paths: readonly string[] = [],
): Promise<void> => {
  const result = await runGit(repository, [
    'commit',
    '-q',
    '-m',
    message,
    ...(paths.length > 0 ? ['--', ...paths] : []),
  ])
  if (result.exitCode !== 0)
    throw new GitCommitFailedError(repository, message, result)
}
