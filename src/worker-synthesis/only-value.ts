/** The value every candidate agrees on, or null when there is none or they
 * differ. */
export const onlyValue = (candidates: readonly string[]): string | null =>
  new Set(candidates).size === 1 ? (candidates[0] ?? null) : null
