import { requireMainBranch } from '../git/require-main-branch.ts'
import type { CitedLedger } from './cited-ledger.ts'
import { commitCitedLedgers } from './commit-cited-ledgers.ts'
import { pushClipsRepository } from './push-clips-repository.ts'

/** One commit on the brain's own `main` carrying nothing but ledger files, then
 * a push. Unlike the ingest pipeline this does not go through a worktree: no
 * wiki page changes, so there is nothing to validate and nothing to review,
 * and the commit stages exactly the ledger paths - another session's dirty
 * file in the tree is never swept in. When origin/main moved, the commit is
 * dropped and made again on top of it, at most twice. There is no rebase: one
 * in this shared checkout can stop half-way on another session's commit, and
 * its autostash can leave conflict markers in another session's edit. Returns
 * the sha origin/main carries. */
export const publishCitedLedgers = async (
  brainRepository: string,
  ledgers: readonly CitedLedger[],
  subject: string,
): Promise<string> => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await requireMainBranch(brainRepository)
    const commit = await commitCitedLedgers(brainRepository, ledgers, subject)
    if (await pushClipsRepository(brainRepository)) return commit
  }
  throw new Error(
    'origin/main kept advancing; no ledger was published, run this again',
  )
}
