import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { commitStagedChanges } from '../git/commit-staged-changes.ts'
import { resolveCommit } from '../git/resolve-commit.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import type { CitedLedger } from './cited-ledger.ts'
import { withdrawCitedLedgers } from './withdraw-cited-ledgers.ts'

/** Writes new ledger files and commits exactly those, returning the commit; on
 * any failure none of them stays. `wx` refuses a ledger that is already there:
 * another machine published it, or another session is writing it. */
export const commitCitedLedgers = async (
  brainRepository: string,
  ledgers: readonly CitedLedger[],
  subject: string,
): Promise<string> => {
  const written: string[] = []
  try {
    for (const { path, text } of ledgers) {
      const absolute = join(brainRepository, path)
      await mkdir(dirname(absolute), { recursive: true })
      await writeFile(absolute, text, { flag: 'wx' })
      written.push(path)
    }
    await runGitOrThrow(brainRepository, ['add', '--', ...written])
    await commitStagedChanges(brainRepository, subject, written)
  } catch (error) {
    throw await withdrawCitedLedgers(brainRepository, written, error)
  }
  return resolveCommit(brainRepository, 'HEAD')
}
