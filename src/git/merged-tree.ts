/** A three-way merge written as a tree. A path in `conflicts` holds conflict
 * markers in that tree. */
export type MergedTree = { tree: string; conflicts: string[] }
