import { ULID_PATTERN } from '../clips/ulid-pattern.ts'

/** Where an approved publication is recorded when its commit is refused: the
 * exact tree on the exact base. Outside `refs/heads/` for ingestDraftRef's
 * reason, and throws on a non-ULID for the same one. */
export const approvedPublishRef = (clipId: string): string => {
  if (!ULID_PATTERN.test(clipId))
    throw new Error(`approvedPublishRef received a non-ULID clip_id: ${clipId}`)
  return `refs/approved-publishes/${clipId}`
}
