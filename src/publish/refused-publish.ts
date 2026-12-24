import type { Ledger } from '../ledger/ledger.ts'

/** An approved publication whose commit never happened. `approved` is the
 * recorded commit the worktree's index was checked against. */
export type RefusedPublish = {
  worktree: string
  approved: string
  ledger: Ledger
  validatedPaths: string[]
}
