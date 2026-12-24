import { resolveCommit } from '../git/resolve-commit.ts'
import { contentValidationFailure } from './content-validation-failure.ts'
import { validateWorktree } from './validate-worktree.ts'
import type { ValidationResult } from './validation-result.ts'

/** validateWorktree for a synthesis that started on `base`. A commit the
 * synthesizer made is refused: validation and review only see what is
 * uncommitted, while publication pushes HEAD and everything under it. */
export const validateSynthesis = async (
  brainRepository: string,
  worktree: string,
  base: string,
): Promise<ValidationResult> =>
  (await resolveCommit(worktree, 'HEAD')) === base
    ? validateWorktree(brainRepository, worktree)
    : contentValidationFailure('the synthesizer committed to its branch')
