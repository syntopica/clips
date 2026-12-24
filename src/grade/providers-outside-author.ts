import { EVERY_GRADE_TIER } from './every-grade-tier.ts'
import { gradeTiersOfAuthor } from './grade-tiers-of-author.ts'
import { providersOfGradeTiers } from './providers-of-grade-tiers.ts'

/** Every worker executor provider except the ones this author occupies, which
 * is what a job sent back to its author has to exclude. */
export const providersOutsideAuthor = (author: string): string[] => {
  const own = providersOfGradeTiers(gradeTiersOfAuthor(author) ?? [])
  return providersOfGradeTiers(EVERY_GRADE_TIER).filter(
    (provider) => !own.includes(provider),
  )
}
