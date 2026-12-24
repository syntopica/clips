/** Whether an address names its page by path alone, so that its whole query is
 * about the visit: a Medium or newsletter post, a post on X, a short video
 * link. */
export const pathIsIdentity = (host: string, path: string): boolean =>
  /(?:^|\.)(?:medium|x|twitter)\.com$|^youtu\.be$/u.test(host) ||
  /-[\da-f]{12}$/u.test(path) ||
  /^\/p\/[^/]+$/u.test(path)
