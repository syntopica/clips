import { runGit } from './run-git.ts'

/** Whether the working tree holds anything the index does not: an edited
 * tracked file or an untracked one. A command that fails counts as yes, the
 * answer that keeps a caller from committing less than is there. */
export const hasUnstagedChanges = async (
  repository: string,
): Promise<boolean> => {
  const edited = await runGit(repository, ['diff', '--quiet'])
  if (edited.exitCode !== 0) return true
  const untracked = await runGit(repository, [
    'ls-files',
    '--others',
    '--exclude-standard',
  ])
  return untracked.exitCode !== 0 || untracked.stdout !== ''
}
