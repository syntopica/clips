import { readFile, rm } from 'node:fs/promises'
import { baseBlobId } from './base-blob-id.ts'
import type { UnreviewedDraft } from './unreviewed-draft.ts'

/** The kept draft, taken off the disk, or null when there is none, it was cut
 * short, or one of its pages has changed since: putting that page back would
 * undo what another clip published. */
export const takeUnreviewedDraft = async (
  file: string,
  worktree: string,
): Promise<UnreviewedDraft | null> => {
  let draft: UnreviewedDraft
  try {
    draft = JSON.parse(await readFile(file, 'utf8')) as UnreviewedDraft
  } catch {
    return null
  }
  await rm(file, { force: true })
  for (const { path, base } of draft.pages)
    if ((await baseBlobId(worktree, path)) !== base) return null
  return draft
}
