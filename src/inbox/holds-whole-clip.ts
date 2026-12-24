import { readFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { runGit } from '../git/run-git.ts'
import type { ArchivedFiles } from './archived-files.ts'
import { trackedInboxFiles } from './tracked-inbox-files.ts'

/** Whether the archive's origin holds everything the inbox copy of a clip does.
 *
 * Contents may differ, because the archive rewrites a clip as it works: its
 * state moves on and its images become local. What it never does is drop a file
 * or cut one short, so a missing file, or one that is only the beginning of the
 * inbox's, is a copy that stopped part-way. */
export const holdsWholeClip = async (
  inbox: string,
  path: string,
  clipsRepository: string,
  archived: ArchivedFiles,
): Promise<boolean> => {
  for (const tracked of await trackedInboxFiles(inbox, path)) {
    const file = relative(path, tracked)
    const absolute = join(inbox, tracked)
    const size = archived.sizes.get(file)
    if (size === undefined) return false
    const original = await readFile(absolute)
    if (size >= original.byteLength) continue
    const { stdout, exitCode } = await runGit(clipsRepository, [
      'show',
      `origin/main:./${archived.directory}/${file}`,
    ])
    // A file cut inside a character ends in a replacement mark once decoded.
    const beginning = stdout.replace(/\uFFFD+$/u, '')
    if (exitCode !== 0 || original.toString('utf8').startsWith(beginning))
      return false
  }
  return true
}
