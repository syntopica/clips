import { relative } from 'node:path'
import { wikiDirectory } from '../layout/wiki-directory.ts'
import { pageSourceFiles } from './page-source-files.ts'
import { sensitiveDirectoryOfFile } from './sensitive-directory-of-file.ts'

/** Why a page may not be graded because of a file it cites, or null.
 *
 * A grading transport is sent the page's evidence whole, so a page that lists a
 * sensitive one under `sources:` would transmit what `sensitivePageRefusal`
 * keeps home. The page is refused rather than graded without that file, whose
 * claims would then all come back unsupported. */
export const sensitiveSourceRefusal = (
  brainRepository: string,
  page: string,
): string | null => {
  const root = wikiDirectory(brainRepository)
  const source = pageSourceFiles(brainRepository, page)
    .map((file) => relative(root, file))
    .find((file) => sensitiveDirectoryOfFile(brainRepository, file) !== null)
  return source === undefined
    ? null
    : `refused: it cites ${source}, and files in that directory are never ` +
        'sent to a grading transport. Read the page against its sources in ' +
        'session instead, then record that in last_verified:.'
}
