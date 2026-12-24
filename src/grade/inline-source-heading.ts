import type { InlineSource } from './inline-source.ts'

/** The line a source's text starts under in a prompt, carrying the markers the
 * page cites it by. Without them a grader cannot tell which text `[S2]` means,
 * because it is given the files found and not the list. */
export const inlineSourceHeading = ({ name, markers }: InlineSource): string =>
  `=== SOURCE ${markers.map((marker) => `[${marker}]`).join(' ')}: ${name} ===`
