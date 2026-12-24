import { GitFailedError } from '../git/git-failed-error.ts'
import { refExists } from '../git/ref-exists.ts'
import { runGit } from '../git/run-git.ts'
import { splitNul } from '../git/split-nul.ts'
import type { ArchivedFiles } from './archived-files.ts'
import { parseClipTreeEntry } from './parse-clip-tree-entry.ts'

/** Every clip a commit holds, by directory name and in any bucket. A clip the
 * archive has processed or parked must not come back as pending because the
 * inbox still carries its original copy.
 *
 * Read from the commit and not from the checkout: a copy whose commit a hook
 * refused, or that stopped part-way, is in the checkout too, and the inbox used
 * to be emptied on the strength of it. */
export const clipsInRef = async (
  clipsRepository: string,
  ref: string,
): Promise<ReadonlyMap<string, ArchivedFiles>> => {
  const found = new Map<string, ArchivedFiles>()
  if (!(await refExists(clipsRepository, ref))) return found
  const args = ['ls-tree', '-r', '-l', '-z', ref, '--', 'clips/']
  const listed = await runGit(clipsRepository, args)
  if (listed.exitCode !== 0)
    throw new GitFailedError(args, listed.exitCode, listed.stderr)
  for (const entry of splitNul(listed.stdout)) {
    const parsed = parseClipTreeEntry(entry)
    if (parsed === null) continue
    const { name, directory, file, size } = parsed
    const sizes = new Map(found.get(name)?.sizes).set(file, size)
    found.set(name, { directory, sizes })
  }
  return found
}
