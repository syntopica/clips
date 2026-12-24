import type { HeldClipReasonInput } from './held-clip-reason-input.ts'

/** Why copying this clip would make things worse, or null when it can be
 * copied, over an earlier copy of itself if there is one. */
export const heldClipReason = ({
  path,
  publishedAt,
  checkedOutAt,
  committed,
}: HeldClipReasonInput): string | null => {
  if (publishedAt !== undefined)
    return publishedAt === path
      ? null
      : `the archive's ${publishedAt} is incomplete`
  if (checkedOutAt !== undefined && checkedOutAt !== path)
    return `the archive's ${checkedOutAt} is not on its origin/main`
  return committed
    ? 'the archive committed it without pushing; push the archive'
    : null
}
