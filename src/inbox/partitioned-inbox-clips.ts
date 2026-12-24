import type { HeldInboxClip } from './held-inbox-clip.ts'

/** What to do with each clip in the inbox: copy it into the archive, only drop
 * it because the archive's origin has it, or leave it where it is. */
export type PartitionedInboxClips = {
  fresh: string[]
  duplicates: string[]
  held: HeldInboxClip[]
}
