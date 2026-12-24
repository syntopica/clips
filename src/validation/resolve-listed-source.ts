import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pageSources } from '../audit/page-sources.ts'
import { addsSource } from '../citations/adds-source.ts'
import { citesNewSource } from '../citations/cites-new-source.ts'
import { resolveNewSourceMarker } from '../citations/resolve-new-source-marker.ts'
import { articleKey } from '../harvest/newsletter/article-key.ts'
import { collectWorktreeChanges } from './collect-worktree-changes.ts'
import { committedPageText } from './committed-page-text.ts'
import { pagePathFailure } from './page-path-failure.ts'
import { readPageText } from './read-page-text.ts'

/** Gives `[SNEW]` its number on a changed page that already listed the clip's
 * address. The model has no entry to add there, and the draft used to be
 * refused although the engine knows which entry is meant. */
export const resolveListedSource = async (
  worktree: string,
  clipUrl: string,
): Promise<void> => {
  const wanted = articleKey(clipUrl)
  for (const change of await collectWorktreeChanges(worktree)) {
    if (change.kind !== 'modified' || pagePathFailure(change.path) !== null)
      continue
    const page = await readPageText(worktree, change.path)
    if (!page.ok || !citesNewSource(page.text)) continue
    const committed = (await committedPageText(worktree, change.path)) ?? ''
    if (addsSource(committed, page.text)) continue
    const position =
      pageSources(page.text).findIndex(
        (source) => articleKey(source) === wanted,
      ) + 1
    if (position > 0)
      await writeFile(
        join(worktree, change.path),
        resolveNewSourceMarker(page.text, position),
      )
  }
}
