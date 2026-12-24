import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { git } from '../testing/git.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'

/** Another writer pushes these files to an origin's main. */
export const advanceOrigin = (
  origin: string,
  files: Record<string, string>,
): void => {
  const clone = join(temporaryDir('ing-other-'), 'repo')
  git(origin, 'clone', '-q', origin, clone)
  git(clone, 'config', 'user.email', 'other@example.com')
  git(clone, 'config', 'user.name', 'Other')
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(clone, path)), { recursive: true })
    writeFileSync(join(clone, path), text)
  }
  git(clone, 'add', '.')
  git(clone, 'commit', '-qm', 'other work')
  git(clone, 'push', '-q', 'origin', 'main')
}
