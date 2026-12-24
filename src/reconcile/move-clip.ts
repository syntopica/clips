import { commitClipMoves } from './commit-clip-moves.ts'
import type { MoveClipInput } from './move-clip-input.ts'

/** One deterministic move in the clips repository: rewrite state.json, git mv
 * the directory to its destination bucket, commit. The caller owns push and
 * retry. */
export const moveClip = async (input: MoveClipInput): Promise<void> => {
  await commitClipMoves(input.clipsRepository, [input], input.subject)
}
