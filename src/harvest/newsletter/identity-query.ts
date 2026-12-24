import { IDENTITY_QUERY_PARAMS } from './identity-query-params.ts'
import { isTrackingParameter } from './is-tracking-parameter.ts'
import { pathIsIdentity } from './path-is-identity.ts'

/** The part of a query that says which page it is, `?` included, or nothing.
 *
 * Kept as it was written, not decoded and written again, so that the Python
 * tools arrive at the same text; in a fixed order, so that two links with the
 * same parameters are one address. */
export const identityQuery = (
  host: string,
  path: string,
  search: string,
): string => {
  const only = IDENTITY_QUERY_PARAMS.get(host)
  if (only === undefined && pathIsIdentity(host, path)) return ''
  const kept = search
    .replace(/^\?/u, '')
    .split('&')
    .filter((pair) => {
      const [name = ''] = pair.split('=')
      return only === undefined
        ? name !== '' && !isTrackingParameter(name)
        : only.includes(name)
    })
    .toSorted((left, right) => (left < right ? -1 : 1))
  return kept.length === 0 ? '' : `?${kept.join('&')}`
}
