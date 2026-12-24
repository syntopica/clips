/** Every text value in a parsed JSON document, in document order. */
export const jsonStringValues = (value: unknown): string[] => {
  if (typeof value === 'string') return [value]
  if (value === null || typeof value !== 'object') return []
  return Object.values(value).flatMap(jsonStringValues)
}
