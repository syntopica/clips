import { fetchPage } from './fetch-page.ts'
import type { FetchedPage } from './fetched-page.ts'
import { isMediumHost } from './is-medium-host.ts'

/** Fetch a page, and once more when a redirect from another host ended on
 * Medium: the first request carried no session, so a member-only article behind
 * a short link would come back as its introduction. */
export const fetchWithSession = async (url: string): Promise<FetchedPage> => {
  const fetched = await fetchPage(url)
  return isMediumHost(fetched.url) && !isMediumHost(url)
    ? fetchPage(fetched.url)
    : fetched
}
