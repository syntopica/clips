import { writeFile } from 'node:fs/promises'
import { gitStatePath } from '../git/git-state-path.ts'
import { DRAIN_ATTEMPTS_FILE } from './drain-attempts-file.ts'
import { readDrainAttempts } from './read-drain-attempts.ts'

/** Record one more failed attempt at a capture and return how many there have
 * been. The capture service keeps no such count, so it lives on this machine. */
export const countDrainAttempt = async (
  clipsRepository: string,
  captureId: string,
): Promise<number> => {
  const path = await gitStatePath(clipsRepository, DRAIN_ATTEMPTS_FILE)
  if (path === null) return 1
  const attempts = await readDrainAttempts(path)
  const count = (attempts[captureId] ?? 0) + 1
  await writeFile(
    path,
    `${JSON.stringify({ ...attempts, [captureId]: count })}\n`,
  )
  return count
}
