import { z } from 'zod'

/** A string cut to `limit` characters. The grader is never told a limit, and
 * refusing a longer text threw the whole paid verdict away with it. */
export const textUpTo = (limit: number) =>
  z.string().transform((text) => text.slice(0, limit))
