/** What every synthesis transport is told about the frontmatter it may not
 * undo. Validation refuses a draft that breaks any of them, so all four prompts
 * carry the same words. */
export const PROTECTED_FRONTMATTER_INSTRUCTION = `- Under contradictions: write a list, one entry a line. Keep every entry the
  page already has, word for word, and only add to it. Never add, change or
  remove a verification:, reviewed: or last_verified: field, and never edit a
  page that says reviewed: true. Validation rejects each of these.`
