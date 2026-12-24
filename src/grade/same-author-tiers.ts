import { gradeTiersOfAuthor } from './grade-tiers-of-author.ts'

/** Whether two authors occupy exactly the same grade tiers, so that keeping a
 * verifier away from one keeps it away from both. An author this lane cannot
 * place is never the same as anyone. */
export const sameAuthorTiers = (first: string, second: string): boolean => {
  const tiers = gradeTiersOfAuthor(first)
  const others = gradeTiersOfAuthor(second)
  return (
    tiers !== null &&
    others !== null &&
    tiers.length === others.length &&
    tiers.every((tier) => others.includes(tier))
  )
}
