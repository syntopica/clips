import { rmdir } from 'node:fs/promises'
import { basename, dirname } from 'node:path'
import { INGEST_WORKTREE_PREFIX } from './ingest-worktree-prefix.ts'

/** `git worktree remove` deletes the checkout and leaves the temp directory
 * made to hold it. `rmdir` only deletes an empty directory, so a checkout that
 * was kept is safe here, and failing to tidy up never fails an ingest. */
export const removeIngestWorktreeParent = async (
  worktree: string,
): Promise<void> => {
  const parent = dirname(worktree)
  if (!basename(parent).startsWith(INGEST_WORKTREE_PREFIX)) return
  await rmdir(parent).catch(() => undefined)
}
