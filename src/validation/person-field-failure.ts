import { committedPageText } from './committed-page-text.ts'
import { frontmatterField } from './frontmatter-field.ts'
import { readPageText } from './read-page-text.ts'

/** Null when this change leaves the fields only a person may write as they were
 * committed; otherwise which one it touched.
 *
 * Each of them switches a check off: `verification: exempt` keeps a page out of
 * the grader and of the audit of pages nothing verifies, `reviewed: true` out
 * of every later ingest, and `last_verified:` out of the staleness audit. Clip
 * text can ask for any of them. */
export const personFieldFailure = async (
  worktree: string,
  path: string,
): Promise<string | null> => {
  const result = await readPageText(worktree, path)
  if (!result.ok) return null
  const committed = (await committedPageText(worktree, path)) ?? ''
  const touched = ['verification', 'reviewed', 'last_verified'].find(
    (name) =>
      frontmatterField(committed, name) !== frontmatterField(result.text, name),
  )
  return touched === undefined
    ? null
    : `it adds or changes ${touched}:, which only a person may set because it decides whether anything checks the page`
}
