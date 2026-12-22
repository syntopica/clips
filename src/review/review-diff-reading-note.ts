/** What the reviewer's copy of a diff looks like, as opposed to what is wrong
 * with it.
 *
 * Both halves are rejections of sound pages on 2026-12-22: a marker judged
 * wrong because its `sources:` entry sat outside the hunk, and a year the
 * worker's redactor had masked in the prompt alone. */
export const REVIEW_DIFF_READING_NOTE = `The pipeline has already resolved every [[S<n>]] marker by position against
the sources: list in the page's frontmatter, so a number whose entry you
cannot see is not a defect. "[REDACTED]" is a mask the transport puts on
your copy of the diff; the page holds the real text. Neither is a reason to
skip or to escalate.`
