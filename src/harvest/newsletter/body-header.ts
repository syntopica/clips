/** One body-content message as the sweep sees it. The sweep only needs a
 * subject and a date to make a triage candidate, and not reading bodies is what
 * keeps a wide window inside the memory discipline `readVexaDigests` documents.
 *
 * `textKey` is the exception, and is asked for only when a subject comes back
 * within the resend days: two messages with one key say the same. Null is a
 * text that could not be read. */
export type BodyHeader = {
  date: string
  subject: string
  textKey: () => string | null
}
