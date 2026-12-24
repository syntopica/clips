/** Where the archive has a clip that its origin does not have whole. */
export type HeldClipReasonInput = {
  path: string
  publishedAt: string | undefined
  checkedOutAt: string | undefined
  committed: boolean
}
