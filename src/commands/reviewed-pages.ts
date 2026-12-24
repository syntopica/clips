import type { ReviewOutcome } from '../review/review-outcome.ts'
import type { SynthesizedPagesResult } from './synthesized-pages-result.ts'

/** A review's verdict and the pages it was given on. */
export type ReviewedPages = ReviewOutcome & { pages: SynthesizedPagesResult }
