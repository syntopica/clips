/** The files of one clip directory in a commit: path inside the clip directory
 * to size in bytes. */
export type ArchivedFiles = {
  directory: string
  sizes: ReadonlyMap<string, number>
}
