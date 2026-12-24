import { resolveCommit } from '../git/resolve-commit.ts'
import { unstageChanges } from '../git/unstage-changes.ts'
import { contentValidationFailure } from './content-validation-failure.ts'
import { resolveListedSource } from './resolve-listed-source.ts'
import { validateWorktree } from './validate-worktree.ts'
import type { ValidationResult } from './validation-result.ts'

/** validateWorktree for a synthesis that started on `base`. A commit the
 * synthesizer made is refused: validation and review only see what is
 * uncommitted, while publication pushes HEAD and everything under it.
 *
 * What it staged is unstaged first: a new page is known by being untracked, so
 * a staged one that nothing links to passed, and one edited after `git add` was
 * refused as an unsupported change. */
export const validateSynthesis = async (
  brainRepository: string,
  worktree: string,
  base: string,
  clipUrl: string,
): Promise<ValidationResult> => {
  if ((await resolveCommit(worktree, 'HEAD')) !== base)
    return contentValidationFailure('the synthesizer committed to its branch')
  await unstageChanges(worktree)
  await resolveListedSource(worktree, clipUrl)
  return validateWorktree(brainRepository, worktree)
}
