/** The tier a model reached through the Claude CLI occupies: the last rung of
 * the worker's synthesis and review ladders. It has its own account and its own
 * quota, so it is not one of the tiers agy serves, and a page one of its models
 * wrote is never graded by another of them. */
export const CLAUDE_GRADE_TIER = 'claude'
