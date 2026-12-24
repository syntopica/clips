import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { generateIndexMap } from '../index-map/generate-index-map.ts'
import { indexRepositoryPath } from '../layout/index-repository-path.ts'
import { formatWorktreePages } from '../validation/format-worktree-pages.ts'

/** Derives the index again from the worktree's pages and stages it. Returns why
 * it could not, or null. */
export const restageIndexMap = async (
  brainRepository: string,
  worktree: string,
): Promise<string | null> => {
  const index = indexRepositoryPath()
  const failure =
    (await generateIndexMap(worktree)) ??
    (await formatWorktreePages(brainRepository, worktree, [index]))
  if (failure === null) await runGitOrThrow(worktree, ['add', '--', index])
  return failure
}
