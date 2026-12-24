import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { JSON_PARSE_FAILED } from '../clips/json-parse-failed.ts'
import { parseJson } from '../clips/parse-json.ts'
import { currentLockOwner } from './current-lock-owner.ts'
import type { LockAcquisitionError } from './lock-acquisition-error.ts'
import { LockHeldError } from './lock-held-error.ts'
import type { LockOwner } from './lock-owner.ts'
import { lockPath } from './lock-path.ts'
import { staleLockReason } from './stale-lock-reason.ts'
import { takeOverStaleLock } from './take-over-stale-lock.ts'

/** Atomic `mkdir` is the acquisition; owner.json is written after, so a lock
 * directory with an unreadable owner file is treated as held - reclaiming on
 * a parse failure would race the writer between its mkdir and its write. One
 * takeover attempt only: losing it means someone else has the lock now. */
export const acquireLock = async (brainRepository: string): Promise<void> => {
  const directory = lockPath(brainRepository)
  await mkdir(join(brainRepository, '.ingest'), { recursive: true })
  const ownerPath = join(directory, 'owner.json')
  try {
    await mkdir(directory)
    await writeFile(ownerPath, JSON.stringify(await currentLockOwner()))
    return
  } catch (error) {
    if ((error as LockAcquisitionError).code !== 'EEXIST') throw error
  }
  const raw = await readFile(ownerPath).catch((): null => null)
  const parsed = raw === null ? JSON_PARSE_FAILED : parseJson(raw)
  if (raw === null || parsed === JSON_PARSE_FAILED)
    throw new LockHeldError(`${directory} exists with no readable owner`)
  const owner = parsed as LockOwner
  if ((await staleLockReason(owner)) === null)
    throw new LockHeldError(
      `held by pid ${String(owner.pid)} on ${owner.hostname}`,
    )
  if (!(await takeOverStaleLock(directory, raw.toString())))
    throw new LockHeldError(`another process took over the stale ${directory}`)
}
