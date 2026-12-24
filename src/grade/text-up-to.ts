import { z } from 'zod'

/** A string cut to `limit` characters. No model is told a limit, and refusing a
 * longer text threw the whole paid answer away with it. */
export const textUpTo = (limit: number) =>
  z.string().transform((text) => text.slice(0, limit))
