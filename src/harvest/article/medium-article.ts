/** A fetched Medium article reduced to what a clip directory needs: the body as
 * markdown plus the metadata that cannot be recovered from the markdown itself.
 * `isLocked` marks a members-only post and `previewOnly` one that came back as
 * its introduction, which is what Medium serves with a 200 once the session has
 * expired.
 * docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md */
export type MediumArticle = {
  title: string
  url: string
  author: string | null
  isLocked: boolean
  previewOnly: boolean
  body: string
}
