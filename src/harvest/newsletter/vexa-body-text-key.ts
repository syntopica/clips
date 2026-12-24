import { htmlTextKey } from './html-text-key.ts'
import { readVexaMessageHtml } from './read-vexa-message-html.ts'

/** The text key of one message, read when first asked for and kept. A body the
 * store does not give is unknown rather than an error: the message is still an
 * article, only not provably a resend. */
export const vexaBodyTextKey = (id: string): (() => string | null) => {
  let key: string | null | undefined
  return () => {
    if (key !== undefined) return key
    try {
      key = htmlTextKey(readVexaMessageHtml(id))
    } catch (error) {
      key = null
      process.stderr.write(
        `could not read the text of an email with a repeated subject: ${error instanceof Error ? error.message : String(error)}\n`,
      )
    }
    return key
  }
}
