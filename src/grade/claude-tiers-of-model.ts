import { AGY_FINE_MODEL } from '../models/agy-fine-model.ts'
import { CLAUDE_GRADE_TIER } from './claude-grade-tier.ts'

/** The grade tiers a Claude CLI run occupies: its own, and agy's fine tier when
 * that is pinned to the same model. The CLI leaves out the effort agy puts in
 * the name, and an alias or an empty name says nothing about the version, so
 * only a full name of another model is told apart. */
export const claudeTiersOfModel = (served: string): readonly string[] =>
  !/^claude-[a-z]+-\d/u.test(served) || AGY_FINE_MODEL.startsWith(served)
    ? [CLAUDE_GRADE_TIER, 'agy-fine']
    : [CLAUDE_GRADE_TIER]
