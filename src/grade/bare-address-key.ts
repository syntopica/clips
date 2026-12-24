/** The key of an address without its query, marked so that it never meets the
 * key of a page that has none: a clip saved under a short address that stood for
 * a whole forum is not evidence for each of its pages. */
export const bareAddressKey = (address: string): string =>
  `without query: ${(address.split('?')[0] ?? '').replace(/\/$/u, '')}`
