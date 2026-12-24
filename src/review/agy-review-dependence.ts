import { authorModelName } from './author-model-name.ts'

/** Why a gate running `model` cannot review what this author wrote, or null
 * when the two are independent.
 *
 * The author is asked, never assumed. selectReviewer compares the configured
 * constants and cannot see a runtime fallback: when agy's Claude quota emptied
 * on 2026-08-08 synthesis continued on the gate's own model, and a gate marking
 * its own work returns a verdict indistinguishable from a real one. Escalating
 * costs one human review; not escalating costs the meaning of every verdict in
 * the batch. */
export const agyReviewDependence = (
  authorModel: string,
  model: string,
): string | null => {
  const author = authorModelName(authorModel)
  if (author === null)
    return `the model that wrote the diff cannot be placed (${authorModel}), so no review can be shown to be independent`
  return author === model
    ? `the diff was written by ${model}, which is this gate's own model - no independent review is possible`
    : null
}
