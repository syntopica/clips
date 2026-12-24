import { htmlTextKey } from '../newsletter/html-text-key.ts'
import type { BodyArticleLocation } from './body-article-location.ts'
import type { BodyArticle } from './body-article.ts'
import type { BodyMessage } from './body-message.ts'

/** The message an address names among those with its sender, subject and day,
 * given newest first, or null when none of them is it.
 *
 * An address without a text names the first of its day, which is the one it was
 * built from; a later one that says something else carries its text. An address
 * from before the day was part of it takes the newest. */
export const selectBodyMessage = (
  { date, text }: BodyArticleLocation,
  messages: readonly BodyMessage[],
  readHtml: (id: string) => string,
): BodyArticle | null => {
  if (text === null) {
    const message = messages.at(date === null ? 0 : -1)
    return message === undefined
      ? null
      : {
          subject: message.subject,
          date: message.date,
          bodyHtml: readHtml(message.id),
        }
  }
  for (const { id, subject, date: day } of messages) {
    const bodyHtml = readHtml(id)
    if (htmlTextKey(bodyHtml)?.startsWith(text) === true)
      return { subject, date: day, bodyHtml }
  }
  return null
}
