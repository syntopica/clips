import { readFile } from 'node:fs/promises'
import { relative } from 'node:path'
import type { EvidenceMarkers } from './evidence-markers.ts'
import type { InlineSource } from './inline-source.ts'

/** Read every evidence file so it can be inlined, naming each by its path
 * relative to the repository it came from.
 *
 * A file that cannot be read fails the run. Left out, its claims would come back
 * as unsupported, or as clean from a grader that did not miss it. */
export const readInlineSources = async (
  root: string,
  evidence: EvidenceMarkers,
): Promise<InlineSource[]> => {
  const sources: InlineSource[] = []
  for (const [path, markers] of evidence) {
    const text = await readFile(path, 'utf8')
    sources.push({ name: relative(root, path) || path, text, markers })
  }
  return sources
}
