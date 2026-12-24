import { formatRejectionGuidance } from './format-rejection-guidance.ts'
import type { Rejection } from './rejection.ts'

/** The rejection history as prompt text for a run that corrects the last
 * refused draft where it stands, in `pages`.
 *
 * Correcting beats writing again: replayed on 2026-12-24 over nine refused
 * clips with two reviews each, a draft corrected in place was approved 15 times
 * of 18, and one written from scratch with the same reasons 8 of 18, no more
 * than the refused draft itself. */
export const formatCorrectionGuidance = (
  rejections: Rejection[],
  pages: readonly string[],
): string => `${formatRejectionGuidance(rejections)}

These pages already hold the draft that was refused last: ${pages.join(', ')}.
Correct it in place: change only the parts the last reason names, as it asks,
and leave the rest of the draft as it is.`
