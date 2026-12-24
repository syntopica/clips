import { CLAUDE_GRADE_TIER } from './claude-grade-tier.ts'
import { EVERY_GRADE_TIER } from './every-grade-tier.ts'
import { gradeTiersOfAuthor } from './grade-tiers-of-author.ts'
import { providersOfGradeTiers } from './providers-of-grade-tiers.ts'

/** Every worker executor provider except the ones this author occupies, which
 * is what a job sent back to its author has to exclude. What the Claude CLI
 * wrote goes back to it alone, whatever other tier its model occupies. */
export const providersOutsideAuthor = (author: string): string[] => {
  const tiers = gradeTiersOfAuthor(author) ?? []
  const own = providersOfGradeTiers(
    tiers.includes(CLAUDE_GRADE_TIER) ? [CLAUDE_GRADE_TIER] : tiers,
  )
  return providersOfGradeTiers(EVERY_GRADE_TIER).filter(
    (provider) => !own.includes(provider),
  )
}
