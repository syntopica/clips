import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { matchesClipFilter } from './matches-clip-filter.ts'
import { singleMatchingClip } from './single-matching-clip.ts'

/** Why a run may not go on with this `--clip`, or null when it names at most
 * one clip or was not given.
 *
 * Clips promoted in the same second share their first eight characters, and
 * `--clip` promises one clip: with such a prefix it published all of them. */
export const clipFilterRefusal = (
  clips: readonly (Clip | ThinClip)[],
  filter: string | null,
): string | null => {
  if (filter === null) return null
  const matching = clips.filter((clip) => matchesClipFilter(clip, filter))
  const named = singleMatchingClip(matching, filter)
  return matching.length > 1 && typeof named === 'string'
    ? `--clip ${named}`
    : null
}
