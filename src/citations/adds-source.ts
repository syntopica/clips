import { pageSources } from '../audit/page-sources.ts'

/** Whether a page lists a source its committed text did not. The same article
 * listed a second time is an added entry too. */
export const addsSource = (committed: string, page: string): boolean => {
  const before = pageSources(committed)
  const after = pageSources(page)
  return (
    after.length > before.length ||
    after.some((source) => !before.includes(source))
  )
}
