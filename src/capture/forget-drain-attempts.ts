import { writeFile } from 'node:fs/promises'
import { gitStatePath } from '../git/git-state-path.ts'
import { DRAIN_ATTEMPTS_FILE } from './drain-attempts-file.ts'
import { readDrainAttempts } from './read-drain-attempts.ts'

/** Drop the count of a capture that left the inbox. */
export const forgetDrainAttempts = async (
  clipsRepository: string,
  captureId: string,
): Promise<void> => {
  const path = await gitStatePath(clipsRepository, DRAIN_ATTEMPTS_FILE)
  if (path === null) return
  const attempts = Object.entries(await readDrainAttempts(path))
  const kept = attempts.filter(([id]) => id !== captureId)
  if (kept.length === attempts.length) return
  await writeFile(path, `${JSON.stringify(Object.fromEntries(kept))}\n`)
}
