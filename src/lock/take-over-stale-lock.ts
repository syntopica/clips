import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { currentLockOwner } from './current-lock-owner.ts'
import type { LockAcquisitionError } from './lock-acquisition-error.ts'

/** Replaces the dead owner `stale` names, unless another process got there
 * first; true when the lock is now this one's.
 *
 * Several processes can read the same dead owner. Removing the directory and
 * making it again let the slower one remove the lock the faster one had just
 * taken: two of them held it in 5 of 25 rounds. So the directory stays, and a
 * `mkdir` named after that owner inside it decides who takes over. The owner is
 * read again after winning, because by then the directory can be a new lock. */
export const takeOverStaleLock = async (
  directory: string,
  stale: string,
): Promise<boolean> => {
  const ownerPath = join(directory, 'owner.json')
  const claim = join(
    directory,
    `taken-${createHash('sha256').update(stale).digest('hex').slice(0, 16)}`,
  )
  try {
    await mkdir(claim)
  } catch (error) {
    const { code } = error as LockAcquisitionError
    if (code === 'EEXIST' || code === 'ENOENT') return false
    throw error
  }
  if ((await readFile(ownerPath, 'utf8').catch(() => null)) !== stale) {
    await rm(claim, { recursive: true, force: true })
    return false
  }
  const next = join(claim, 'owner.json')
  await writeFile(next, JSON.stringify(await currentLockOwner()))
  await rename(next, ownerPath)
  return true
}
