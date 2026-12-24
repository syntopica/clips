import { join } from 'node:path'
import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { articleDedupKey } from '../harvest/newsletter/article-dedup-key.ts'

/** The `index.md` of every clip that can be evidence, under the dedup key of
 * its article. A thin clip has no url to match on, and a body-less one is a
 * capture that failed: matching it reports the absence of a source as its
 * presence. */
export const clipPathsByArticle = (
  clips: readonly (Clip | ThinClip)[],
): ReadonlyMap<string, readonly string[]> => {
  const paths = new Map<string, string[]>()
  for (const clip of clips) {
    if (clip.kind !== 'clip') continue
    if (clip.metadata.snapshot_mode === 'omitted') continue
    const key = articleDedupKey(clip.metadata.normalized_url)
    const path = join(clip.directory, 'index.md')
    paths.set(key, [...(paths.get(key) ?? []), path])
  }
  return paths
}
