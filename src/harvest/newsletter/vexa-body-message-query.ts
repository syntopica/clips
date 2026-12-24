/** One sender's messages with their bodies, newest first, for resolving a
 * subject slug at promotion time.
 *
 * Deliberately **without** the trash filter the sweep queries carry: the sweep
 * must not resurrect processed mail, but a promotion is an explicit
 * instruction, and the mail deletion pass may have trashed the message between
 * tick and fetch. The body survives in Vexa until the upstream expunge.
 *
 * Newest first, which `selectBodyMessage` counts on.
 *
 * Parameter: the lowercased sender address. */
export const VEXA_BODY_MESSAGE_QUERY = `
  SELECT m.id AS id, m.date_utc AS date, COALESCE(m.subject, '') AS subject
  FROM messages m
  WHERE LOWER(TRIM(m.from_addr)) = ?
    AND m.has_html = 1
  ORDER BY m.date_utc DESC
`
