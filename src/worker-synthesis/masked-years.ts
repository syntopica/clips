/** Every year `original` has where the masked text has a mark, with `left` and
 * `right` characters of the surrounding text matching. All three texts have
 * their whitespace collapsed. */
export const maskedYears = (
  original: string,
  [before, after]: readonly [string, string],
  [left, right]: readonly [number, number],
): string[] => {
  if (before.length < left || after.length < right) return []
  const head = before.slice(before.length - left)
  const tail = after.slice(0, right)
  return [...original.matchAll(/(?<!\d)(?:19|20)\d\d(?!\d)/gu)]
    .filter(
      ({ index }) =>
        original.slice(0, index).endsWith(head) &&
        original.startsWith(tail, index + 4),
    )
    .map(([year]) => year)
}
