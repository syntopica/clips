import { REDACTION_MARK } from './redaction-mark.ts'
import { restoreMaskedText } from './restore-masked-text.ts'
import type { WorkerPageWrite } from './worker-page-write.ts'
import type { WorkerWritingInput } from './worker-writing-input.ts'

/** The writes with their redaction marks restored, or why one cannot be. */
export const restoreMaskedWrites = (
  writes: readonly WorkerPageWrite[],
  { shown, clipText }: Pick<WorkerWritingInput, 'shown' | 'clipText'>,
): WorkerPageWrite[] | string => {
  const restored: WorkerPageWrite[] = []
  for (const write of writes) {
    if (`${write.path}${write.link_from ?? ''}`.includes(REDACTION_MARK))
      return 'a page is named with a redaction mark, so which page it is cannot be told'
    const committed = shown.find(({ path }) => path === write.path)?.content
    const content = restoreMaskedText(write.content, committed ?? '', clipText)
    if (content === null)
      return `${write.path} carries a redaction mark whose text is not on the page or in the clip`
    restored.push({ ...write, content })
  }
  return restored
}
