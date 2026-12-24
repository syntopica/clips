import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { UnreviewedDraftPage } from './unreviewed-draft-page.ts'

/** Put a kept draft's pages back into a worktree, returning their paths. */
export const writeDraftPages = async (
  worktree: string,
  pages: readonly UnreviewedDraftPage[],
): Promise<string[]> => {
  for (const { path, text } of pages) {
    const target = join(worktree, path)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, text)
  }
  return pages.map(({ path }) => path)
}
