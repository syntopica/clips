import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gitStatePath } from '../git/git-state-path.ts'
import { sha256Hex } from '../harvest/promote/sha256-hex.ts'

/** Where the unreviewed draft of one clip is kept: in the git directory, as
 * this machine's own state. Named after the clip's text and the rejections it
 * was written under, so a clip that changed or was refused since is written
 * anew. Null outside a git repository or for a clip that cannot be read. */
export const unreviewedDraftPath = async (
  worktree: string,
  clipDirectory: string,
  guidance: string,
): Promise<string | null> => {
  const directory = await gitStatePath(worktree, 'clips-unreviewed-drafts')
  const clip = await readFile(join(clipDirectory, 'index.md'), 'utf8').catch(
    () => null,
  )
  return directory === null || clip === null
    ? null
    : join(
        directory,
        `${sha256Hex(JSON.stringify([clipDirectory, clip, guidance]))}.json`,
      )
}
