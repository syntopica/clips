import { lstat } from 'node:fs/promises'
import { join } from 'node:path'
import { GitCommitFailedError } from '../git/git-commit-failed-error.ts'
import { clipRelativePath } from './clip-relative-path.ts'
import { rebucketedPath } from './rebucketed-path.ts'
import type { StageClipMoveInput } from './stage-clip-move-input.ts'
import { stageClipMove } from './stage-clip-move.ts'

/** Takes back staged clip moves, last first, and returns the error to throw:
 * why they were not committed, and whether every clip is back. A clip still at
 * its old path was never moved and is skipped. */
export const undoClipMoves = async (
  undos: readonly StageClipMoveInput[],
  cause: unknown,
): Promise<Error> => {
  const stuck: string[] = []
  for (const undo of [...undos].reverse()) {
    const { clipsRepository, sourceBucket, destinationBucket } = undo
    const moved = clipRelativePath(clipsRepository, undo.clipDirectory)
    const home = rebucketedPath(moved, sourceBucket, destinationBucket)
    if (await lstat(join(clipsRepository, home)).catch(() => null)) continue
    try {
      await stageClipMove(undo)
    } catch (error) {
      stuck.push(
        `${moved}: ${error instanceof Error ? error.message : String(error)}`,
      )
    }
  }
  const message = cause instanceof Error ? cause.message : String(cause)
  if (stuck.length > 0)
    return new Error(
      `${message}\nThe clip move could not be undone and is still staged:\n${stuck.join('\n')}`,
      { cause },
    )
  const reason = cause instanceof GitCommitFailedError ? cause.refusal : message
  return new Error(
    `${reason}\nThe clip move was undone; resolve this and run it again`,
    { cause },
  )
}
