import { committedPageText } from './committed-page-text.ts'
import { readPageText } from './read-page-text.ts'
import { verificationField } from './verification-field.ts'

/** Null when this change leaves the page's `verification:` field as committed;
 * otherwise why not.
 *
 * `verification: exempt` keeps a page out of the grader and out of the audit of
 * pages nothing verifies. Clip text can ask for it, so only a person may write
 * it. */
export const verificationFieldFailure = async (
  worktree: string,
  path: string,
): Promise<string | null> => {
  const result = await readPageText(worktree, path)
  if (!result.ok) return null
  const committed = (await committedPageText(worktree, path)) ?? ''
  return verificationField(committed) === verificationField(result.text)
    ? null
    : 'it adds or changes verification:, which only a person may set because it decides whether anything checks the page'
}
