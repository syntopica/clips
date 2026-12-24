import { pageSources } from '../audit/page-sources.ts'
import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { evidenceClipPaths } from './evidence-clip-paths.ts'

/** Why a page may not be graded because of a clip it cites, or null.
 *
 * A clip marked private or restricted is never handed to a synthesizer, and a
 * grader would be sent it whole. Refused rather than graded without it, for the
 * reason `sensitiveSourceRefusal` gives. */
export const privateClipRefusal = (
  page: string,
  clips: readonly (Clip | ThinClip)[],
): string | null => {
  const withheld = clips.filter(
    (clip) =>
      clip.kind === 'clip' &&
      ['private', 'restricted'].includes(clip.metadata.sensitivity),
  )
  return evidenceClipPaths(pageSources(page), withheld).length === 0
    ? null
    : 'refused: it cites a clip marked private or restricted, and those are ' +
        'never sent to a grading transport. Read the page against its sources ' +
        'in session instead, then record that in last_verified:.'
}
