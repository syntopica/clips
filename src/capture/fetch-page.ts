import { z } from 'zod'
import { runCommand } from '../harvest/run-command.ts'
import type { FetchedPage } from './fetched-page.ts'
import { pageRequestHeaders } from './page-request-headers.ts'
import { PAGE_TRANSPORT_PATH } from './page-transport-path.ts'

/** GET one page as HTML, through Python's TLS stack.
 *
 * See `page_transport.py` for why the request cannot usefully be made from
 * Node: measured on 2026-08-04, the same User-Agent got 403 from medium.com and
 * elpais.com through `fetch` and 200 from both through this. */
export const fetchPage = async (url: string): Promise<FetchedPage> => {
  // An address with accents is one a browser would escape; Python refuses it.
  const address = new URL(url).href
  const { stdout } = await runCommand(
    'python3',
    [PAGE_TRANSPORT_PATH, address],
    {
      encoding: 'utf8',
      // The transport caps a page at 16 MiB; JSON escapes can make it longer.
      maxBuffer: 64 * 1024 * 1024,
      env: {
        ...process.env,
        PAGE_HEADERS: JSON.stringify(pageRequestHeaders(url)),
      },
    },
  )
  return z.object({ html: z.string(), url: z.url() }).parse(JSON.parse(stdout))
}
