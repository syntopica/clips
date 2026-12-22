import { CLAUDE_GRADE_TIER } from './claude-grade-tier.ts'
import { LOCAL_GRADE_TIER } from './local-grade-tier.ts'
import { OPENROUTER_GRADE_TIER } from './openrouter-grade-tier.ts'

/** Every tier a page could be graded on, which is also the answer that leaves
 * the author/verifier guard with nowhere safe to go.
 *
 * Used as the conservative reading of an author the grade lane does not
 * recognise: an unknown model may be any of these, so none of them can be
 * ruled free. The Claude CLI, local and OpenRouter tiers are here because
 * the worker's queues can fall through to any of them. */
export const EVERY_GRADE_TIER: readonly string[] = [
  'codex',
  'agy-fine',
  'agy-bulk',
  'cursor',
  CLAUDE_GRADE_TIER,
  LOCAL_GRADE_TIER,
  OPENROUTER_GRADE_TIER,
]
