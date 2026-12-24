import { commitStagedChanges } from '../git/commit-staged-changes.ts'
import { requireMainBranch } from '../git/require-main-branch.ts'
import { clipMoveUndo } from './clip-move-undo.ts'
import type { StageClipMoveInput } from './stage-clip-move-input.ts'
import { stageClipMove } from './stage-clip-move.ts'
import { undoClipMoves } from './undo-clip-moves.ts'

/** Moves clips under one commit on main, or leaves every one where it was. A
 * hook or another session's merge can refuse the commit, and a move left staged
 * then read as done to every later run while no other machine ever saw it. */
export const commitClipMoves = async (
  clipsRepository: string,
  moves: readonly StageClipMoveInput[],
  subject: string,
): Promise<void> => {
  await requireMainBranch(clipsRepository)
  const undos: StageClipMoveInput[] = []
  const paths: string[] = []
  try {
    for (const move of moves) {
      undos.push(await clipMoveUndo(move))
      paths.push(...(await stageClipMove(move)))
    }
    await commitStagedChanges(clipsRepository, subject, paths)
  } catch (error) {
    throw await undoClipMoves(undos, error)
  }
}
