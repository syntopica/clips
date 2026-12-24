import { isMediumHost } from '../../capture/is-medium-host.ts'
import { mediumCookieHeader } from './medium-cookie-header.ts'
import { MEDIUM_USER_AGENT } from './medium-user-agent.ts'

/** The headers for one article fetch, with the owner's session only for Medium.
 *
 * The harvest takes any link shaped like a Medium post, so publications on
 * their own domain and sites that merely look like one arrive here too. They
 * are fetched without the session; a member-only article there comes back as
 * its introduction and the promotion refuses it. */
export const mediumPageHeaders = (
  url: string,
  cookies: Map<string, string>,
): Record<string, string> => ({
  ...(isMediumHost(url) ? { Cookie: mediumCookieHeader(cookies) } : {}),
  'User-Agent': MEDIUM_USER_AGENT,
  'Accept-Encoding': 'gzip',
})
