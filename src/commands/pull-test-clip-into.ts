import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { git } from '../testing/git.ts'

/** Commit one clip to a repository and push it. */
export const clipInto = (
  repository: string,
  path: string,
  clipId: string,
): void => {
  mkdirSync(join(repository, path), { recursive: true })
  writeFileSync(
    join(repository, path, 'metadata.json'),
    `${JSON.stringify({ clip_id: clipId })}\n`,
  )
  writeFileSync(join(repository, path, 'index.md'), '# page\n')
  git(repository, 'add', '.')
  git(repository, 'commit', '-qm', `Clip ${clipId}`)
  git(repository, 'push', '-q', 'origin', 'main')
}
