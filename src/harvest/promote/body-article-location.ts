/** Where an email article is: `date` is null in the addresses written before the
 * day became part of them. */
export type BodyArticleLocation = {
  sender: string
  slug: string
  date: string | null
}
