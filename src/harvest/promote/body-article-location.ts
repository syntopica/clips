/** Where an email article is: `date` is null in the addresses written before the
 * day became part of them, and `text` starts the text key of a message that is
 * not the first of its day with this subject. */
export type BodyArticleLocation = {
  sender: string
  slug: string
  date: string | null
  text: string | null
}
