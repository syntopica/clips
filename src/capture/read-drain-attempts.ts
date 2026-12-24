import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { parseJson } from '../clips/parse-json.ts'

/** Failed attempts per capture id. A missing or damaged file reads as none,
 * which costs a few more attempts and nothing else. */
export const readDrainAttempts = async (
  path: string,
): Promise<Record<string, number>> => {
  const raw = await readFile(path).catch(() => null)
  if (raw === null) return {}
  const parsed = z.record(z.string(), z.number()).safeParse(parseJson(raw))
  return parsed.success ? parsed.data : {}
}
