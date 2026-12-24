/** What the reviewer's copy of a diff looks like, as opposed to what is wrong
 * with it.
 *
 * Each part answers a verdict on a sound page: on 2026-12-22 a marker judged
 * wrong because its `sources:` entry sat outside the hunk, and a year the
 * worker's redactor had masked in the prompt alone; on 2026-11-24 a clip
 * escalated because the page's `summary` had not been updated, which
 * EXISTING_FRONTMATTER_INSTRUCTION forbids the synthesis to do. */
export const REVIEW_DIFF_READING_NOTE = `The pipeline has already resolved every [[S<n>]] marker by position against
the sources: list in the page's frontmatter, and the lines after the diff say
which entry each added marker names, so a number whose entry the diff does not
show is not a defect. "[REDACTED]" is a mask the transport puts on
your copy of the diff; the page holds the real text. An existing page keeps
its title and summary as they were on purpose, so a summary that does not
mention the new material is not a defect. None of these is a reason to skip
or to escalate.`
