import { DatabaseSync } from 'node:sqlite'
import { readVexaMessageHtml } from '../newsletter/read-vexa-message-html.ts'
import { VEXA_BODY_MESSAGE_QUERY } from '../newsletter/vexa-body-message-query.ts'
import { VEXA_DATABASE_PATH } from '../newsletter/vexa-database-path.ts'
import type { BodyArticleLocation } from './body-article-location.ts'
import type { BodyArticle } from './body-article.ts'
import { bodyMessageOfRow } from './body-message-of-row.ts'
import type { BodyMessage } from './body-message.ts'
import { matchesBodyArticle } from './matches-body-article.ts'
import { selectBodyMessage } from './select-body-message.ts'

/** Resolve a body-content identity to its message, and throw with the identity
 * spelled out when there is none - the promotion loop reports the throw against
 * the one article and carries on.
 *
 * The handle settings match the sweep readers, for the reasons documented on
 * `readVexaDigests`. */
export const readVexaBodyArticle = (
  location: BodyArticleLocation,
): BodyArticle => {
  const { sender, slug, date } = location
  const matches: BodyMessage[] = []
  const database = new DatabaseSync(VEXA_DATABASE_PATH, {
    readOnly: true,
    timeout: 30_000,
  })
  try {
    const rows = database
      .prepare(VEXA_BODY_MESSAGE_QUERY)
      .iterate(sender.toLowerCase())
    for (const row of rows) {
      const message = bodyMessageOfRow(row)
      if (
        message !== null &&
        matchesBodyArticle(location, message.subject, message.date)
      )
        matches.push(message)
    }
  } finally {
    database.close()
  }
  const article = selectBodyMessage(location, matches, readVexaMessageHtml)
  if (article !== null) return article
  throw new Error(
    `no message from ${sender} matches subject slug "${slug}"${date === null ? '' : ` on ${date}`}`,
  )
}
