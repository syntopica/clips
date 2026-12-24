import { EXIT_CODE } from '../cli/exit-code.ts'
import { fetchOrigin } from '../git/fetch-origin.ts'
import { collectCommitMessage } from './collect-commit-message.ts'
import { commitAndPushUntilSettled } from './commit-and-push-until-settled.ts'
import { copyClipsIntoArchive } from './copy-clips-into-archive.ts'
import { handOverCommitMessage } from './hand-over-commit-message.ts'
import { inboxPendingClips } from './inbox-pending-clips.ts'
import { partitionInboxClips } from './partition-inbox-clips.ts'
import { removeClipsFromInbox } from './remove-clips-from-inbox.ts'

/** Hand the inbox's pending clips to the archive, in the only order that never
 * loses one: copy and push into the archive first, remove from the inbox
 * second. A crash between the two leaves duplicates, which the next run
 * recognises on the archive's origin and removes without copying. */
export const collectInbox = async (
  inbox: string,
  clipsRepository: string,
): Promise<number> => {
  const pending = await inboxPendingClips(inbox)
  if (pending.length > 0) await fetchOrigin(clipsRepository)
  const { fresh, duplicates, held } = await partitionInboxClips(
    inbox,
    clipsRepository,
    pending,
  )
  if (fresh.length > 0)
    await commitAndPushUntilSettled(
      clipsRepository,
      collectCommitMessage(fresh.length),
      fresh,
      async () => copyClipsIntoArchive(inbox, clipsRepository, fresh),
    )
  const handed = [...fresh, ...duplicates]
  if (handed.length > 0)
    await commitAndPushUntilSettled(
      inbox,
      handOverCommitMessage(handed.length),
      handed,
      async () => removeClipsFromInbox(inbox, handed),
    )
  process.stdout.write(
    `collected ${String(fresh.length)} clips into the archive, ${String(duplicates.length)} already archived; ${held.length === 0 ? 'inbox empty' : `${String(held.length)} kept in the inbox`}\n`,
  )
  for (const { path, reason } of held)
    process.stderr.write(`${path}: kept in the inbox: ${reason}\n`)
  return held.length === 0 ? EXIT_CODE.success : EXIT_CODE.clipsStopped
}
