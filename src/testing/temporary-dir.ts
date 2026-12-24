import { mkdtempSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { trackTempRoot } from './track-temp-root.ts'

/** Creates a fresh temp directory under the given prefix and tracks it for
 * cleanup once the test file finishes. The real path, because macOS reaches its
 * temp directory through a symlink. */
export const temporaryDir = (prefix: string): string => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), prefix)))
  trackTempRoot(root)
  return root
}
