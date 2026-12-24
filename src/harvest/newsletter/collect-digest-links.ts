import type { CollectedDigestLinks } from '../collected-digest-links.ts'
import type { CollectDigestLinksInput } from './collect-digest-links-input.ts'
import { deduplicateDigestLinks } from './deduplicate-digest-links.ts'
import { readBodySender } from './read-body-sender.ts'
import { readDigestSender } from './read-digest-sender.ts'

/** Walk every allowlisted sender's mail and return the deduplicated articles.
 *
 * Reading is the cheap half of this lane: the bodies come from Vexa's local
 * store, so nothing here touches the network or a credential. A digest-links
 * sender's bodies are consumed and dropped as they arrive - only the extracted
 * links are kept, which is what lets a wide window run at all. A body-content
 * sender is cheaper still: each message *is* one article, so only its subject
 * and date are read, and its text only when the subject comes back within days.
 * SPEC: docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md */
export const collectDigestLinks = (
  input: CollectDigestLinksInput,
): CollectedDigestLinks => {
  const harvests = [...input.senderShapes].map(([sender, shape]) => ({
    sender,
    ...(shape === 'digest-links'
      ? readDigestSender(sender, input.readDigests(sender))
      : readBodySender(sender, input.since, input.readBodyHeaders(sender))),
  }))
  const links = harvests.flatMap((one) => one.links)
  const senders = harvests.map((one) => ({
    sender: one.sender,
    emailCount: one.emailCount,
    linkCount: one.links.length,
  }))
  return {
    articles: deduplicateDigestLinks(links),
    emailCount: senders.reduce((total, one) => total + one.emailCount, 0),
    linkCount: links.length,
    missingBodies: harvests.flatMap((one) => one.missingBodies),
    malformedLinks: harvests.reduce(
      (total, one) => total + one.malformedLinks,
      0,
    ),
    senders,
  }
}
