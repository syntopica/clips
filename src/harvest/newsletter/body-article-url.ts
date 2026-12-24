import { bodySubjectSlug } from './body-subject-slug.ts'

/** The synthetic identity of a body-content article:
 * `vexa://<sender-domain>/<sender-local>/<subject-slug>/<date>`.
 *
 * Sender, subject and day rather than a message id, because the identity must
 * survive a Vexa store rebuild and promotion must be able to resolve it to a
 * message body. The day is that of the first of a series of resends - see
 * `bodyMessageLinks`. The domain is the URL host so `buildClipMetadata`'s
 * `site` reads as the sender's site rather than a scheme artifact; the local
 * part rides as the first path segment, percent-encoded, because a `@` in the
 * authority would read as userinfo and normalization would silently drop it.
 * Two messages of one day that say different things need `textKey`, the key of
 * the later one, in their address; with a prefix of it the later one is found
 * again.
 * SPEC: docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md */
export const bodyArticleUrl = (
  sender: string,
  subject: string,
  date: string,
  textKey: string | null = null,
): string => {
  const at = sender.lastIndexOf('@')
  const local = sender.slice(0, at)
  const domain = sender.slice(at + 1).toLowerCase()
  return `vexa://${domain}/${encodeURIComponent(local)}/${bodySubjectSlug(subject)}/${date}${textKey === null ? '' : `/${textKey.slice(0, 12)}`}`
}
