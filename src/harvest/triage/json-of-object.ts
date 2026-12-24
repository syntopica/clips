/** An object as JSON text, or null for anything that is not one. */
export const jsonOfObject = (value: unknown): string | null =>
  typeof value === 'object' && value !== null ? JSON.stringify(value) : null
