import { join } from 'node:path'
import { clipAddress } from '../clips/clip-address.ts'
import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { clipArticleKeys } from '../harvest/promote/clip-article-keys.ts'
import { bareAddressKey } from './bare-address-key.ts'

/** The `index.md` of every clip that can be evidence, under the dedup key of
 * its article and of the address it was captured from. A thin clip has no url to match on, and a body-less one is a
 * capture that failed: matching it reports the absence of a source as its
 * presence. */
export const clipPathsByArticle = (
  clips: readonly (Clip | ThinClip)[],
): ReadonlyMap<string, readonly string[]> => {
  const paths = new Map<string, string[]>()
  for (const clip of clips) {
    if (clip.kind !== 'clip') continue
    if (clip.metadata.snapshot_mode === 'omitted') continue
    const path = join(clip.directory, 'index.md')
    const { url, normalized_url: normalized } = clip.metadata
    const address = clipAddress(clip.metadata)
    const keys = clipArticleKeys(url, normalized)
    const bare = address.includes('?') ? [] : [bareAddressKey(address)]
    for (const key of new Set([...keys, ...bare]))
      paths.set(key, [...(paths.get(key) ?? []), path])
  }
  return paths
}
