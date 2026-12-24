import { bareAddressKey } from './bare-address-key.ts'
import { citationDedupKey } from './citation-dedup-key.ts'

/** The clips one citation names. A cited address with a query no clip has falls
 * back to the clip captured from that page without any: pages were cited with
 * parameters that only chose a view. */
export const citedClipPaths = (
  byArticle: ReadonlyMap<string, readonly string[]>,
  sourceUrl: string,
): readonly string[] =>
  byArticle.get(citationDedupKey(sourceUrl)) ??
  byArticle.get(bareAddressKey(sourceUrl)) ??
  []
