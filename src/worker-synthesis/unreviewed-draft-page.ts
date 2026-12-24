/** One page of a kept draft: its text, and the blob it had in the commit the
 * draft was written on, or null for a page the draft created. */
export type UnreviewedDraftPage = {
  path: string
  base: string | null
  text: string
}
