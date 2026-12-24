import { collapseWhitespace } from '../newsletter/collapse-whitespace.ts'

/** Square brackets in an article title would close the markdown link early and
 * leave the URL as visible text. Medium titles do contain them (`[Part 1]`,
 * `[2026]`), so they are swapped for parentheses rather than escaped: the
 * triage files are read by a human, and a backslash run reads worse than a
 * parenthesis. A line break would end the entry, so it becomes a space. */
export const escapeMarkdownLinkText = (title: string): string =>
  collapseWhitespace(title).replaceAll('[', '(').replaceAll(']', ')')
