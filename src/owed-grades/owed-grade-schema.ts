import { z } from 'zod'

export const OwedGradeSchema = z.object({
  baseSha: z.string(),
  validatedPaths: z.array(z.string()),
  model: z.string(),
})
