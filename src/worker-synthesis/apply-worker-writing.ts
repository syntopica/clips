import { applyWorkerPageWrites } from './apply-worker-page-writes.ts'
import { restoreMaskedWrites } from './restore-masked-writes.ts'
import type { WorkerPageWrite } from './worker-page-write.ts'
import type { WorkerWritingInput } from './worker-writing-input.ts'

/** The writing pass's pages, unmasked and written: the paths written, or why
 * none were. */
export const applyWorkerWriting = async (
  input: WorkerWritingInput,
  writes: readonly WorkerPageWrite[],
): Promise<string[] | string> => {
  const pages = restoreMaskedWrites(writes, input)
  if (typeof pages === 'string') return pages
  return applyWorkerPageWrites(
    input.worktree,
    pages,
    input.shown.map(({ path }) => path),
    input.directories,
  )
}
