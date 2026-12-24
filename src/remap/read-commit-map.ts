import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/** Old commit to new commit, as `git filter-repo` left it beside the history
 * it rewrote. */
export const readCommitMap = async (
  repository: string,
): Promise<ReadonlyMap<string, string>> => {
  const text = await readFile(
    join(repository, '.git', 'filter-repo', 'commit-map'),
    'utf8',
  )
  const map = new Map<string, string>()
  for (const line of text.split('\n').slice(1)) {
    const [old, next] = line.trim().split(/\s+/)
    if (old?.length === 40 && next?.length === 40) map.set(old, next)
  }
  return map
}
