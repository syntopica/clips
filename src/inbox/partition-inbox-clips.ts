import { basename, join, relative } from 'node:path'
import { discoverClips } from '../clips/discover-clips.ts'
import { clipsInRef } from './clips-in-ref.ts'
import { heldClipReason } from './held-clip-reason.ts'
import { holdsWholeClip } from './holds-whole-clip.ts'
import type { PartitionedInboxClips } from './partitioned-inbox-clips.ts'

/** Split the inbox's pending clips by what the archive's origin has of them.
 *
 * Only a clip whole on origin/main leaves the inbox uncopied. A copy that is
 * merely in the checkout, or cut short, is written again over itself. The two
 * cases a copy would make worse are held instead: a clip the checkout has in
 * another bucket, or has committed without pushing. */
export const partitionInboxClips = async (
  inbox: string,
  clipsRepository: string,
  pending: readonly string[],
): Promise<PartitionedInboxClips> => {
  const published = await clipsInRef(clipsRepository, 'origin/main')
  const committed = await clipsInRef(clipsRepository, 'HEAD')
  const inCheckout = new Map(
    (await discoverClips(clipsRepository)).map((clip) => [
      basename(clip.directory),
      relative(clipsRepository, clip.directory),
    ]),
  )
  const parts: PartitionedInboxClips = { fresh: [], duplicates: [], held: [] }
  for (const path of pending) {
    const name = basename(path)
    const archived = published.get(name)
    if (
      archived !== undefined &&
      (await holdsWholeClip(join(inbox, path), clipsRepository, archived))
    ) {
      parts.duplicates.push(path)
      continue
    }
    const reason = heldClipReason({
      path,
      publishedAt: archived?.directory,
      checkedOutAt: inCheckout.get(name),
      committed: committed.has(name),
    })
    if (reason !== null) parts.held.push({ path, reason })
    else parts.fresh.push(path)
  }
  return parts
}
