import type { ReviewVerdict } from '../review/review-verdict.ts'
import type { Reviewer } from '../review/reviewer.ts'

export const verdictReviewer = (verdict: ReviewVerdict): Reviewer => ({
  automatic: false,
  review: async () =>
    Promise.resolve({
      verdict,
      reason: verdict === 'skip' ? 'scripted rejection' : '',
    }),
})
