import { GitFailedError } from './git-failed-error.ts'
import type { MergedTree } from './merged-tree.ts'
import { runGit } from './run-git.ts'
import { splitNul } from './split-nul.ts'

/** Merges two commits over an explicit base without touching any checkout,
 * index or ref. `merge-tree` exits 0 when clean and 1 on conflicts; anything
 * else is a failure. Rename detection is off, so the result differs from `ours`
 * only in paths `theirs` changed: a renamed page is a conflict, not a file
 * written somewhere nobody checked. */
export const mergeIntoTree = async (
  repository: string,
  base: string,
  ours: string,
  theirs: string,
): Promise<MergedTree> => {
  const args = [
    '-c',
    'merge.renames=false',
    'merge-tree',
    '--write-tree',
    '--name-only',
    '--no-messages',
    '-z',
    `--merge-base=${base}`,
    ours,
    theirs,
  ]
  const result = await runGit(repository, args)
  const [tree, ...conflicts] = splitNul(result.stdout)
  if (result.exitCode > 1 || tree === undefined)
    throw new GitFailedError(args, result.exitCode, result.stderr)
  return { tree, conflicts }
}
