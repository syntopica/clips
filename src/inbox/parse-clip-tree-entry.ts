import type { ClipTreeEntry } from './clip-tree-entry.ts'

/** One line of `git ls-tree -l` as a clip's file, or null for a path that is
 * not inside a clip directory. */
export const parseClipTreeEntry = (entry: string): ClipTreeEntry | null => {
  const parts =
    /(?<size>\d+)\t(?<directory>clips\/[^/]+\/\d+\/\d+\/(?<name>[^/]+))\/(?<file>.+)$/su.exec(
      entry,
    )?.groups
  if (parts === undefined) return null
  const { name = '', directory = '', file = '', size } = parts
  return { name, directory, file, size: Number(size) }
}
