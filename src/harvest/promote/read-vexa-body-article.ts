import { DatabaseSync } from 'node:sqlite'
import { readVexaMessageHtml } from '../newsletter/read-vexa-message-html.ts'
import { VEXA_BODY_MESSAGE_QUERY } from '../newsletter/vexa-body-message-query.ts'
import { VEXA_DATABASE_PATH } from '../newsletter/vexa-database-path.ts'
import type { BodyArticleLocation } from './body-article-location.ts'
import type { BodyArticle } from './body-article.ts'
import { matchesBodyArticle } from './matches-body-article.ts'

/** Resolve a body-content identity to the newest message it matches, and throw with the identity spelled out when nothing does -
 * the promotion loop reports the throw against the one article and carries on.
 *
 * Streamed newest-first and stopped at the first hit, so at most one body
 * beyond the match is ever materialised. The handle settings match the sweep
 * readers, for the reasons documented on `readVexaDigests`. */
export const readVexaBodyArticle = (
  location: BodyArticleLocation,
): BodyArticle => {
  const { sender, slug, date: day } = location
  const database = new DatabaseSync(VEXA_DATABASE_PATH, {
    readOnly: true,
    timeout: 30_000,
  })
  try {
    const rows = database
      .prepare(VEXA_BODY_MESSAGE_QUERY)
      .iterate(sender.toLowerCase())
    for (const row of rows) {
      if (
        typeof row['date'] !== 'string' ||
        typeof row['subject'] !== 'string' ||
        typeof row['id'] !== 'string'
      )
        continue
      const date = row['date'].slice(0, 10)
      if (!matchesBodyArticle(location, row['subject'], date)) continue
      return {
        subject: row['subject'],
        date,
        bodyHtml: readVexaMessageHtml(row['id']),
      }
    }
  } finally {
    database.close()
  }
  throw new Error(
    `no message from ${sender} matches subject slug "${slug}"${day === null ? '' : ` on ${day}`}`,
  )
}
