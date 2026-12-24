/** The clip and the worktree a worker's pages are chosen from. */
export type WorkerSelectionInput = {
  clipText: string
  worktree: string
  directories: readonly string[]
  /** The rejection history. It is not in the selection prompt, only in the
   * job's key, so a clip refused since the last run is asked about anew. */
  guidance: string
}
