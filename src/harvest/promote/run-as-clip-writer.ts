import { EXIT_CODE } from '../../cli/exit-code.ts'
import { gitStatePath } from '../../git/git-state-path.ts'
import { acquireLock } from '../../lock/acquire-lock.ts'
import { LockHeldError } from '../../lock/lock-held-error.ts'
import { releaseLock } from '../../lock/release-lock.ts'
import { CLIP_WRITER_LOCK } from './clip-writer-lock.ts'

/** Run one command that writes new clips, and refuse while another one runs.
 *
 * Drain and promote read once which articles the store has. Two of them at the
 * same time both missed what the other wrote, and saved the article twice. Not
 * the ingest lock: an ingest runs for hours, and saving clips beside it is safe.
 * A store outside git has nowhere to keep the lock and runs without one. */
export const runAsClipWriter = async (
  clipsRepository: string,
  run: () => Promise<number>,
): Promise<number> => {
  const lock = await gitStatePath(clipsRepository, CLIP_WRITER_LOCK)
  if (lock === null) return run()
  try {
    await acquireLock(lock)
  } catch (error) {
    if (!(error instanceof LockHeldError)) throw error
    process.stderr.write(
      `another drain or promote is writing clips (${error.reason}); run this again when it has ended\n`,
    )
    return EXIT_CODE.lockHeld
  }
  try {
    return await run()
  } finally {
    await releaseLock(lock)
  }
}
