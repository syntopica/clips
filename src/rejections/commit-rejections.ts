import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { readFileIfPresent } from '../clips/read-file-if-present.ts'
import { commitStagedChanges } from '../git/commit-staged-changes.ts'
import { runGitOrThrow } from '../git/run-git-or-throw.ts'
import { runGit } from '../git/run-git.ts'

/** Replaces one clip's `rejections.json` under one commit, or leaves it as it
 * was. An entry a refused commit left behind counted as a rejection on this
 * machine only, and the next run added another for the same draft. */
export const commitRejections = async (
  clipsRepository: string,
  relative: string,
  text: string,
  subject: string,
): Promise<void> => {
  const path = join(clipsRepository, relative)
  const before = await readFileIfPresent(path)
  try {
    await writeFile(path, text)
    await runGitOrThrow(clipsRepository, ['add', '--', relative])
    await commitStagedChanges(clipsRepository, subject, [relative])
  } catch (error) {
    await (before === null
      ? rm(path, { force: true })
      : writeFile(path, before))
    await runGit(clipsRepository, ['reset', '-q', '--', relative])
    throw error
  }
}
