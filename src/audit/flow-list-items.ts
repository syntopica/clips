/** The items of a YAML list written on one line, `[a, "b, c"]`, as written. A
 * comma inside quotes belongs to its item. */
export const flowListItems = (written: string): string[] =>
  (
    written
      .replace(/^\[/u, '')
      .replace(/\]\s*(?:#.*)?$/u, '')
      .match(/(?:"[^"]*"|'[^']*'|[^,"'])+/gu) ?? []
  )
    .map((item) => item.trim())
    .filter((item) => item !== '')
