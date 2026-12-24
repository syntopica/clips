import { realpathSync } from 'node:fs'
import { join, relative } from 'node:path'
import { wikiDirectory } from '../layout/wiki-directory.ts'
import { SENSITIVE_PAGE_DIRECTORIES } from './sensitive-page-directories.ts'

/** The sensitive directory a file under the page root lies in, or null.
 *
 * Judged on where the path leads rather than on how it was typed: `./business/`,
 * `topics/../business/`, a symlink into the directory and, on a disk that
 * ignores case, `Business/` all open the same page. The path as written counts
 * as well, so a file kept there as a link elsewhere is still covered, and the
 * directory counts as lying in itself. */
export const sensitiveDirectoryOfFile = (
  brainRepository: string,
  path: string,
): string | null => {
  const root = wikiDirectory(brainRepository)
  const spellings = [relative(root, join(root, path))]
  try {
    spellings.push(relative(realpathSync(root), realpathSync(join(root, path))))
  } catch {
    // A path to nothing has no other spelling, and nothing to send.
  }
  return (
    SENSITIVE_PAGE_DIRECTORIES.find((prefix) =>
      spellings.some((spelling) =>
        `${spelling}/`.toLowerCase().startsWith(prefix),
      ),
    ) ?? null
  )
}
