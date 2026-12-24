/** The paragraphs and list items of a page, each joined into one line.
 *
 * The wiki wraps its prose, so a sentence rarely ends on the line it starts on.
 * A heading, a table row and a quoted line stay on their own. A block with an
 * odd number of straight quotes is given back line by line: one stray mark (an
 * inch, a dropped quote) would otherwise pair up every later one wrongly. */
export const proseBlocks = (
  lines: readonly (readonly [number, string])[],
): readonly string[] => {
  const blocks: string[][] = []
  let previous = Number.NEGATIVE_INFINITY
  for (const [number, line] of lines) {
    const text = line.trim()
    const continues =
      number === previous + 1 &&
      text !== '' &&
      !/^(?:[-*+]\s|\d+[.)]\s|[#|>])/u.test(text)
    const block = blocks.at(-1)
    if (continues && block !== undefined) block.push(text)
    else blocks.push([text])
    previous = text === '' || /^[#|]/u.test(text) ? Number.NaN : number
  }
  return blocks.flatMap((block) => {
    const joined = block.join(' ')
    return joined.split('"').length % 2 === 1 ? [joined] : block
  })
}
