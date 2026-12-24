import { gradeTiersOfAuthor } from '../grade/grade-tiers-of-author.ts'
import { AGY_BULK_MODEL } from '../models/agy-bulk-model.ts'
import { AGY_FINE_MODEL } from '../models/agy-fine-model.ts'
import { AGY_SECOND_REVIEW_MODEL } from '../models/agy-second-review-model.ts'
import { WORKER_AUTHOR_PREFIX } from '../worker-synthesis/worker-author-prefix.ts'

/** The model name an author is compared by at the review gate, or null for an
 * author nobody can place.
 *
 * A page written through the worker records `worker:<provider>/<model>`, so a
 * bare comparison never matched and the primary review model could approve its
 * own work. Null must escalate: `worker:unreported` may be any model, and so
 * may an agy executor whose model is not one this engine pins. */
export const authorModelName = (author: string): string | null => {
  const agy = `${WORKER_AUTHOR_PREFIX}agy/`
  if (!author.startsWith(agy))
    return gradeTiersOfAuthor(author) === null ? null : author
  const model = author.slice(agy.length)
  const pinned: readonly string[] = [
    AGY_BULK_MODEL,
    AGY_FINE_MODEL,
    AGY_SECOND_REVIEW_MODEL,
  ]
  return pinned.includes(model) ? model : null
}
