/** Every run of whitespace as one space: a model reflows the lines it copies. */
export const collapseWhitespace = (text: string): string =>
  text.replaceAll(/\s+/gu, ' ')
