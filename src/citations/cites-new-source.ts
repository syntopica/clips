/** Whether a page carries the marker for the source a synthesis just added, in
 * a claim or as a label in its `## Sources` list. */
export const citesNewSource = (page: string): boolean =>
  /\[SNEW\]|^- SNEW\b/m.test(page)
