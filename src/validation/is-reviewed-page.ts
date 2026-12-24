/** Does this page's frontmatter opt out of pipeline writes? `reviewed: true` is
 * the curated-page marker SCHEMA.md defines, and the boundary is opt-in on
 * purpose: inferring the same thing from git history fired on 86 of 90 pages
 * and carried no information, which is why that check was dropped.
 *
 * Structural, like frontmatterFailure, and for the same reason - a YAML parse
 * would reject legitimate pages over formatting. A page whose frontmatter is
 * missing or unterminated carries no marker, which is the safe answer here:
 * unreadable means unprotected, never protected.
 *
 * Every spelling a person would take for true counts, quotes and a trailing
 * comment included: this is the only mechanical guard on a curated page, and
 * one read as unmarked is rewritten without a word.
 */
export const isReviewedPage = (text: string): boolean => {
  const lines = text.split(/\r?\n/u)
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1
  return lines
    .slice(1, Math.max(end, 1))
    .some((line) =>
      /^\s*reviewed\s*:\s+(["']?)true\1\s*(?:\s#.*)?$/iu.test(line),
    )
}
