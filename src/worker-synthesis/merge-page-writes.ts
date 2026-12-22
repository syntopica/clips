import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { mergePageWrite } from './merge-page-write.ts'
import type { WorkerPageWrite } from './worker-page-write.ts'

/** The writes with every one to an existing page applied to the page on disk,
 * so each holds complete content, or the reason one cannot be. */
export const mergePageWrites = async (
  worktree: string,
  writes: readonly WorkerPageWrite[],
  created: ReadonlySet<string>,
): Promise<WorkerPageWrite[] | string> => {
  const merged: WorkerPageWrite[] = []
  for (const write of writes) {
    if (created.has(write.path)) {
      merged.push(write)
      continue
    }
    const committed = await readFile(join(worktree, write.path), 'utf8')
    const result = mergePageWrite(committed, write.content)
    if ('refused' in result) return `${write.path}: ${result.refused}`
    merged.push({ ...write, content: result.content })
  }
  return merged
}
