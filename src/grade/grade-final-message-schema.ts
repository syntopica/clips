import { z } from 'zod'
import { textUpTo } from './text-up-to.ts'

/** The runtime validator for the grader's schema-constrained final message. The
 * JSON Schema handed to --output-schema lives in grade-output-schema.ts and the
 * two describe the same shape. */
export const GradeFinalMessageSchema = z.object({
  unsupported: z.array(
    z.object({ claim: textUpTo(2000), why: textUpTo(2000) }),
  ),
  uncheckable: z.array(textUpTo(2000)),
  /** Defaulted rather than required, so a log written before this class existed
   * still parses. A grader that omits it found none; a grader that cannot emit
   * it at all is a transport problem the runner already reports. */
  misattributed: z
    .array(
      z.object({
        claim: textUpTo(2000),
        marker: textUpTo(100),
        shouldBe: textUpTo(100).nullable(),
        why: textUpTo(2000),
      }),
    )
    .default([]),
  /** Optional for the same reason: a log from before it was asked for. */
  claims_checked: z.number().int().nonnegative().optional(),
  summary: textUpTo(2000),
  verdict: z.enum(['clean', 'unsupported']),
})
