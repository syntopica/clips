import { MASK_CONTEXT_LENGTH } from './mask-context-length.ts'

/** Every word of any kind `original` has between the text on both sides of a
 * mark. All three texts have their whitespace collapsed. */
export const maskedWords = (
  original: string,
  [before, after]: readonly [string, string],
): string[] => {
  const head = before.slice(-MASK_CONTEXT_LENGTH)
  const tail = after.slice(0, MASK_CONTEXT_LENGTH)
  if (head.length < MASK_CONTEXT_LENGTH || tail === '') return []
  return original
    .split(head)
    .slice(1)
    .filter((rest) => rest.includes(tail))
    .map((rest) => rest.slice(0, rest.indexOf(tail)))
    .filter((value) => /^\S+$/u.test(value))
}
