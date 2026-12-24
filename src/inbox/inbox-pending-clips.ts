import { trackedInboxFiles } from './tracked-inbox-files.ts'

/** The clip directories the browser clipper has committed to the inbox, as
 * inbox-relative paths `clips/pending/YYYY/MM/<directory>`. The clipper only
 * ever writes pending; anything else under the inbox's `clips/` is history
 * from before the archive moved into the instance and is not collected. */
export const inboxPendingClips = async (inbox: string): Promise<string[]> => {
  const files = await trackedInboxFiles(inbox, 'clips/pending')
  const directories = files.flatMap((file) => {
    const segments = file.split('/')
    return segments.length > 5 ? [segments.slice(0, 5).join('/')] : []
  })
  return [...new Set(directories)].toSorted()
}
