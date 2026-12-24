/** One labelled item of a page's `## Sources` list: its position number, the
 * line after its last one, and the text its label is written in. */
export type NumberedSourceItem = {
  readonly position: number
  readonly end: number
  readonly before: string
  readonly after: string
}
