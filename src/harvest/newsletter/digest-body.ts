/** One newsletter message as the transport hands it over: the day it arrived
 * and its body as markdown, or null when the mail store has no body for it -
 * not downloaded yet, or evicted from the cache.
 *
 * There is no message id because there is nothing left to fetch - the body
 * arrives with the row, unlike the list-then-read shape this replaced. */
export type DigestBody = {
  date: string
  body: string | null
}
