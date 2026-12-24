import type { DigestBody } from './digest-body.ts'
import { extractDigestLinks } from './extract-digest-links.ts'
import { MARKDOWN_LINK_PATTERN } from './markdown-link-pattern.ts'
import type { SenderHarvest } from './sender-harvest.ts'

/** The article links of one sender's digests. Bodies are consumed as they come
 * and only their links are kept, which is what lets a wide window run. */
export const readDigestSender = (
  sender: string,
  messages: Iterable<DigestBody>,
): SenderHarvest => {
  const read: SenderHarvest = {
    links: [],
    emailCount: 0,
    missingBodies: [],
    malformedLinks: 0,
  }
  for (const { date, body } of messages) {
    if (body === null) {
      read.missingBodies.push(date)
      continue
    }
    read.emailCount += 1
    for (const link of extractDigestLinks(body))
      read.links.push({ ...link, date, sender })
    for (const [, , url = ''] of body.matchAll(MARKDOWN_LINK_PATTERN))
      if (!URL.canParse(url)) read.malformedLinks += 1
  }
  return read
}
