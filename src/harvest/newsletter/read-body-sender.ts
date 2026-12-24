import type { BodyHeader } from './body-header.ts'
import { bodyMessageLinks } from './body-message-links.ts'
import type { SenderHarvest } from './sender-harvest.ts'

/** The articles of a sender whose messages are the articles. */
export const readBodySender = (
  sender: string,
  since: string,
  headers: Iterable<BodyHeader>,
): SenderHarvest => {
  const links = bodyMessageLinks(sender, since, headers)
  return {
    links,
    emailCount: links.length,
    missingBodies: [],
    malformedLinks: 0,
  }
}
