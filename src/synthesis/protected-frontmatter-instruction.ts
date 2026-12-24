/** What every synthesis transport is told about the frontmatter it may not
 * undo. Validation refuses a draft that breaks either rule, so all four prompts
 * carry the same words. */
export const PROTECTED_FRONTMATTER_INSTRUCTION = `- Under contradictions: write a list, one entry a line. Keep every entry the
  page already has, word for word, and only add to it. Never add, change or
  remove a verification: field. Validation rejects either.`
