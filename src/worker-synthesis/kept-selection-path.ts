import { join } from 'node:path'
import { gitStatePath } from '../git/git-state-path.ts'
import { sha256Hex } from '../harvest/promote/sha256-hex.ts'

/** Where the answer to one selection prompt is kept: in the git directory, as
 * this machine's own state. Null outside a git repository. */
export const keptSelectionPath = async (
  worktree: string,
  prompt: string,
  attempt = '',
): Promise<string | null> => {
  const directory = await gitStatePath(worktree, 'clips-selections')
  return directory === null
    ? null
    : join(directory, `${sha256Hex(`${attempt}\n${prompt}`)}.json`)
}
