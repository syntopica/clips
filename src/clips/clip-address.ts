import { normalizeArticleUrl } from '../harvest/newsletter/normalize-article-url.ts'
import type { ClipMetadata } from './clip-metadata.ts'

/** The address that names a clip's page and no other.
 *
 * `normalized_url` is that for every clip saved since 2026-12-24. Before, it
 * lost its whole query, so all the pages of one forum have the same one; those
 * clips are named by the address they were captured from. */
export const clipAddress = ({
  url,
  normalized_url: stored,
}: Pick<ClipMetadata, 'url' | 'normalized_url'>): string => {
  if (!URL.canParse(url)) return stored
  const captured = normalizeArticleUrl(url)
  return captured.split('?')[0] === stored ? captured : stored
}
