import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { GitCommitFailedError } from '../git/git-commit-failed-error.ts'
import { runGit } from '../git/run-git.ts'

/** Unstages and deletes ledgers this run wrote and could not commit, and
 * returns the error to throw. A ledger left in the checkout counts as published
 * to every later run, which then never publishes it. */
export const withdrawCitedLedgers = async (
  brainRepository: string,
  written: readonly string[],
  cause: unknown,
): Promise<Error> => {
  const message =
    cause instanceof GitCommitFailedError
      ? cause.refusal
      : cause instanceof Error
        ? cause.message
        : String(cause)
  if (written.length === 0) return new Error(message, { cause })
  for (const path of written)
    await rm(join(brainRepository, path), { force: true })
  const unstage = await runGit(brainRepository, [
    'reset',
    '-q',
    '--',
    ...written,
  ])
  return new Error(
    unstage.exitCode === 0
      ? `${message}\nThe ledgers this run wrote were removed; resolve this and run it again`
      : `${message}\nThe ledgers this run wrote were deleted but are still staged: ${unstage.stderr.trim()}`,
    { cause },
  )
}
