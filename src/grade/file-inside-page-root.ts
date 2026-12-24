import { realpathSync, statSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { wikiDirectory } from '../layout/wiki-directory.ts'

/** The absolute path of a file under the page root, or null.
 *
 * Judged on where the path leads as well as on how it is written: a link inside
 * the root that points out of it would otherwise put any file of the machine in
 * a prompt. A directory is not a file, and neither is a path to nothing. */
export const fileInsidePageRoot = (
  brainRepository: string,
  path: string,
): string | null => {
  const root = resolve(wikiDirectory(brainRepository))
  const absolute = resolve(root, path)
  const outside = (from: string, to: string): boolean =>
    /^(?:$|\.\.(?:\/|$))/u.test(relative(from, to))
  if (outside(root, absolute)) return null
  try {
    if (outside(realpathSync(root), realpathSync(absolute))) return null
    return statSync(absolute).isFile() ? absolute : null
  } catch {
    return null
  }
}
