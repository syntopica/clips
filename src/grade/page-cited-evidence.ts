import { frontmatterListLines } from '../audit/frontmatter-list-lines.ts'
import type { Clip } from '../clips/clip.ts'
import type { ThinClip } from '../clips/thin-clip.ts'
import { citationDedupKey } from './citation-dedup-key.ts'
import type { CitedEvidence } from './cited-evidence.ts'
import { clipPathsByArticle } from './clip-paths-by-article.ts'
import { namesSource } from './names-source.ts'
import { resolveLocalSource } from './resolve-local-source.ts'
import { sourceEntryValues } from './source-entry-values.ts'
import { xThreadEvidencePaths } from './x-thread-evidence-paths.ts'

/** Every file on disk a page's citations resolve to, from all three evidence
 * classes this wiki has, in the order the page lists them.
 *
 * Clips are the ordinary case. An X status url resolves against `sources/x/` as
 * well - the same class the audit gained on 2026-08-11, which the grader lacked
 * until 2026-08-22 and which made it read a scraped thread's citations as
 * unsupported. An entry that is a path is already a local file.
 *
 * Each file keeps the marker of the entry that named it, because a claim cites
 * a position and only the list says which file stands there. An entry with
 * nothing on disk is still counted: left out, a page with one clip and one
 * missing file read as `1/1 cited sources on disk` while the claims from the
 * missing one came back unsupported. */
export const pageCitedEvidence = (
  brainRepository: string,
  page: string,
  clips: readonly (Clip | ThinClip)[],
): CitedEvidence => {
  const byArticle = clipPathsByArticle(clips)
  const markers = new Map<string, string[]>()
  let cited = 0
  let resolved = 0
  const entries = sourceEntryValues(frontmatterListLines(page, 'sources'))
  for (const [index, entry] of entries.entries()) {
    const local = resolveLocalSource(brainRepository, entry)
    const paths = /^(?:https?|vexa):\/\//.test(entry)
      ? [
          ...(byArticle.get(citationDedupKey(entry)) ?? []),
          ...xThreadEvidencePaths(brainRepository, [entry]),
        ]
      : local === null
        ? []
        : [local]
    if (paths.length > 0) resolved += 1
    if (paths.length > 0 || namesSource(entry)) cited += 1
    for (const path of paths)
      markers.set(path, [...(markers.get(path) ?? []), `S${String(index + 1)}`])
  }
  return { cited, resolved, markers }
}
