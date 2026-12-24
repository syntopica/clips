import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { SynthesizerIdentity } from '../synthesis/synthesizer-identity.ts'
import { baseBlobId } from './base-blob-id.ts'
import type { UnreviewedDraft } from './unreviewed-draft.ts'

/** Write the draft in this worktree to `file`, for the run that will get it
 * reviewed. */
export const keepUnreviewedDraft = async (
  file: string,
  worktree: string,
  paths: readonly string[],
  identity: SynthesizerIdentity,
): Promise<void> => {
  const pages = await Promise.all(
    paths.map(async (path) => ({
      path,
      base: await baseBlobId(worktree, path),
      text: await readFile(join(worktree, path), 'utf8'),
    })),
  )
  const draft: UnreviewedDraft = { identity, pages }
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, JSON.stringify(draft))
}
