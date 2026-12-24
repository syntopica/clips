import type { WorkerInferenceFailure } from '../worker-synthesis/worker-inference-failure.ts'
import type { ReviewOutcome } from './review-outcome.ts'

/** What a review job without an answer decides. One that failed escalates; one
 * that was lost, is still waiting or found the ladder spent decides nothing,
 * as in synthesis, so no person is asked to requeue a clip nobody judged. */
export const unfinishedReview = (
  answer: WorkerInferenceFailure,
): ReviewOutcome => {
  const reason = `review: ${answer.failure}`
  if (answer.exhausted === true) return { verdict: 'exhausted', reason }
  if (answer.interrupted === true) return { verdict: 'pending', reason }
  return { verdict: 'claude', reason }
}
