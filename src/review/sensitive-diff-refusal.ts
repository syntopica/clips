import { SENSITIVE_PAGE_DIRECTORIES } from '../grade/sensitive-page-directories.ts'
import { repositoryPagePath } from '../layout/repository-page-path.ts'

/** Why a diff must not be sent to an automatic reviewer, or null when it may
 * be.
 *
 * The grade lane got this guard on 2026-09-11, and this is the same rule seen
 * from the other end. A review prompt inlines the whole diff, so a synthesis
 * that touched `business/companies.md` would carry that page's changed lines -
 * credentials among them - to a model vendor, through a pass whose whole point
 * is that no person read it first.
 *
 * It decides from the paths git lists and from the diff's own headers, because
 * the header is what the transmitted text actually is. Git quotes a path with
 * unusual characters, and a user's settings can change or drop the `a/` prefix;
 * each of those used to read as harmless, so a header that is not in the one
 * expected form now refuses. A match escalates to a person instead of refusing
 * outright: unlike grading, the work still has to be decided, and a human gate
 * is the reviewer these pages were always supposed to get.
 *
 * Both carry repository paths, so each directory is matched under the page
 * root: `business/` alone stopped matching anything the day the owner's pages
 * moved to `brain/business/`. */
export const sensitiveDiffRefusal = (
  diff: string,
  changedPaths: readonly string[],
): string | null => {
  const touched = [...changedPaths]
  for (const line of diff.split('\n')) {
    if (!line.startsWith('diff --git ')) continue
    const path = /^diff --git a\/(.+) b\/\1$/u.exec(line)?.[1]
    if (path === undefined)
      return 'the diff has a file header that cannot be read, so the pages it touches are unknown'
    touched.push(path)
  }
  const directory = SENSITIVE_PAGE_DIRECTORIES.find((prefix) =>
    touched.some((path) => path.startsWith(repositoryPagePath(prefix))),
  )
  return directory === undefined
    ? null
    : `the diff touches a ${directory} page, which is never sent to an automatic reviewer`
}
