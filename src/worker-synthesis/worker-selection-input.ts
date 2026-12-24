/** The clip and the worktree a worker's pages are chosen from. */
export type WorkerSelectionInput = {
  clipText: string
  worktree: string
  directories: readonly string[]
}
