import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { WorkerInferenceAnswer } from './worker-inference-answer.ts'

/** Run the writing pass with the selection it follows from on disk, and drop
 * that once the pass has ended. A job that was lost, is parked or has not ended
 * keeps it for the run that will collect it. */
export const writeWithKeptSelection = async (
  path: string,
  selection: WorkerInferenceAnswer,
  write: () => Promise<WorkerInferenceAnswer>,
): Promise<WorkerInferenceAnswer> => {
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, JSON.stringify(selection))
  const answer = await write()
  const unfinished =
    'failure' in answer &&
    (answer.interrupted === true || answer.exhausted === true)
  if (!unfinished) await rm(path, { force: true })
  return answer
}
