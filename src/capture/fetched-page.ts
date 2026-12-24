/** One page as the transport served it. `url` is where the bytes came from,
 * which differs from the address asked for after a redirect. */
export type FetchedPage = { html: string; url: string }
