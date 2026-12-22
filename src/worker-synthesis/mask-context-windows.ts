/** How many characters on each side of a mark have to match the original,
 * tried in order. A reworded sentence often keeps only one side. */
export const MASK_CONTEXT_WINDOWS: readonly (readonly [number, number])[] = [
  [24, 24],
  [10, 10],
  [16, 0],
  [0, 16],
]
