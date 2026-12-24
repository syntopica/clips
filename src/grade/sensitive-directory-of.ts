import { repositoryPagePath } from '../layout/repository-page-path.ts'
import { SENSITIVE_PAGE_DIRECTORIES } from './sensitive-page-directories.ts'

/** The sensitive page directory a repository path lies in, or null.
 *
 * Each directory is matched under the page root: `business/` alone stopped
 * matching anything the day the owner's pages moved to `brain/business/`. */
export const sensitiveDirectoryOf = (path: string): string | null =>
  SENSITIVE_PAGE_DIRECTORIES.find((prefix) =>
    path.startsWith(repositoryPagePath(prefix)),
  ) ?? null
