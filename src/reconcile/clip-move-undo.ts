import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { clipRelativePath } from './clip-relative-path.ts'
import { rebucketedPath } from './rebucketed-path.ts'
import type { StageClipMoveInput } from './stage-clip-move-input.ts'

/** The move that takes this one back, holding the state.json bytes the clip has
 * now. Read it before staging the move, which replaces them. */
export const clipMoveUndo = async (
  move: StageClipMoveInput,
): Promise<StageClipMoveInput> => ({
  clipsRepository: move.clipsRepository,
  clipDirectory: join(
    move.clipsRepository,
    rebucketedPath(
      clipRelativePath(move.clipsRepository, move.clipDirectory),
      move.sourceBucket,
      move.destinationBucket,
    ),
  ),
  sourceBucket: move.destinationBucket,
  destinationBucket: move.sourceBucket,
  state: await readFile(join(move.clipDirectory, 'state.json'), 'utf8'),
})
