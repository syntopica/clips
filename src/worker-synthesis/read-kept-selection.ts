import { readFile } from 'node:fs/promises'
import type { WorkerInferenceAnswer } from './worker-inference-answer.ts'

/** A kept selection answer, or null when there is none or it was cut short. */
export const readKeptSelection = async (
  path: string | null,
): Promise<WorkerInferenceAnswer | null> => {
  if (path === null) return null
  try {
    return JSON.parse(await readFile(path, 'utf8')) as WorkerInferenceAnswer
  } catch {
    return null
  }
}
