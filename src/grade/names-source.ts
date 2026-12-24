/** Whether a `sources:` entry names something to open: a url or a file. The
 * list also carries free-text provenance lines, whose first word is all an
 * entry reader keeps of them, and those were never evidence that could be
 * missing. */
export const namesSource = (entry: string): boolean => /[/.]/.test(entry)
