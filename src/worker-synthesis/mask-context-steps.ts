import { MASK_CONTEXT_LENGTH } from './mask-context-length.ts'

/** How many characters on each side of a mark have to match an original,
 * longest first. The windows of one step count as equally good, so everything
 * they find has to agree.
 *
 * A reworded sentence often keeps only one side, which is why the last step
 * exists. It is weak evidence: a phrase as common as `was released in` in the
 * committed page used to win over the clip's exact sentence and put the wrong
 * year on the page. */
export const MASK_CONTEXT_STEPS: readonly (readonly (readonly [
  number,
  number,
])[])[] = [
  [[24, 24]],
  [[MASK_CONTEXT_LENGTH, MASK_CONTEXT_LENGTH]],
  [[10, 10]],
  [
    [MASK_CONTEXT_LENGTH, 0],
    [0, MASK_CONTEXT_LENGTH],
  ],
]
