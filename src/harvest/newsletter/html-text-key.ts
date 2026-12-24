import { Parser } from 'htmlparser2'
import { sha256Hex } from '../promote/sha256-hex.ts'
import { collapseWhitespace } from './collapse-whitespace.ts'
import { isSkippedContentTag } from './is-skipped-content-tag.ts'

/** A hash of the words in a message body, or null when it has none. Addresses
 * are left out, because each send carries its own tracking links. */
export const htmlTextKey = (html: string): string | null => {
  const parts: string[] = []
  let skipping = 0
  const parser = new Parser({
    onopentag(name) {
      if (isSkippedContentTag(name)) skipping += 1
    },
    ontext(text) {
      if (skipping === 0) parts.push(text)
    },
    onclosetag(name) {
      parts.push(' ')
      if (isSkippedContentTag(name) && skipping > 0) skipping -= 1
    },
  })
  parser.write(html)
  parser.end()
  const text = collapseWhitespace(
    parts.join('').replaceAll(/https?:\/\/\S+/giu, ' '),
  ).trim()
  return text === '' ? null : sha256Hex(text)
}
