/** What marks a synthesis as the correction of a draft the worktree already
 * holds: the pages of that draft, and the model that wrote it. The correction
 * has to come from the same author, because the reviewer that reads it next is
 * only kept away from one. */
export type DraftCorrection = {
  author: string
  pages: readonly string[]
}
