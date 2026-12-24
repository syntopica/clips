import { ULID_PATTERN } from '../clips/ulid-pattern.ts'
import { runGit } from '../git/run-git.ts'
import { ledgerRelativePath } from '../ledger/ledger-relative-path.ts'
import { originalBranchName } from './original-branch-name.ts'

/** Deletes a clip's backup branch once its publication is on origin/main, and
 * returns whether it did. The proof is the ledger file itself, byte for byte:
 * the rebuilt commit carries the same one, while the ledger of an earlier
 * ingest of this clip differs and says nothing about this commit. */
export const removePublishedOriginal = async (
  repository: string,
  clipId: string,
): Promise<boolean> => {
  if (!ULID_PATTERN.test(clipId)) return false
  const branch = originalBranchName(clipId)
  const ledger = ledgerRelativePath(clipId)
  const blob = await runGit(repository, [
    'rev-parse',
    '--verify',
    '--quiet',
    `refs/heads/${branch}:${ledger}`,
  ])
  if (blob.exitCode !== 0) return false
  const published = await runGit(repository, [
    'log',
    '-1',
    '--format=%H',
    `--find-object=${blob.stdout.trim()}`,
    'origin/main',
    '--',
    ledger,
  ])
  if (published.exitCode !== 0 || published.stdout.trim() === '') return false
  const deleted = await runGit(repository, ['branch', '-D', branch])
  return deleted.exitCode === 0
}
