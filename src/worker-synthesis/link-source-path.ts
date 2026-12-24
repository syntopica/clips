import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { isReviewedPage } from '../validation/is-reviewed-page.ts'

/** The page to add a new page's link to: the named one, or the first other page
 * the model was shown when a person has marked the named one reviewed. Null
 * when every one of them is marked. The gate refuses any edit to a reviewed
 * page, the engine's own link included, and parked the clip for it. */
export const linkSourcePath = async (
  worktree: string,
  named: string,
  shown: readonly string[],
): Promise<string | null> => {
  for (const path of new Set([named, ...shown])) {
    const content = await readFile(join(worktree, path), 'utf8').catch(() => '')
    if (!isReviewedPage(content)) return path
  }
  return null
}
