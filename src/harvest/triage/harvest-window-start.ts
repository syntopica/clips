import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { daysBefore } from '../days-before.ts'
import { isHarvestDate } from '../is-harvest-date.ts'
import { defaultWindowStart } from './default-window-start.ts'
import { NEWSLETTER_SWEEP_MARKER } from './newsletter-sweep-marker.ts'
import { SWEEP_OVERLAP_DAYS } from './sweep-overlap-days.ts'
import { triageRootPath } from './triage-root-path.ts'

/** The date the newsletter sweep reads mail from: the most recent run that
 * actually read newsletters, or `defaultWindowStart` when there is none.
 *
 * Spark's one-day cache used to bound this run by accident. Reading Vexa
 * reaches the whole archive, and an unbounded sweep would re-classify
 * everything already triaged - the 2026-07-30 run alone covered 1499 articles
 * from 188 emails, and classification is the first stage that spends quota.
 *
 * Only a directory carrying `NEWSLETTER_SWEEP_MARKER` counts, because a dated
 * directory on its own proves nothing about newsletters - see that constant for
 * the two ways one gets written without any being read.
 *
 * The window starts `SWEEP_OVERLAP_DAYS` before that run, because mail can reach
 * the store days after its own date. An article already on an earlier list is
 * left out before classification, so overlap costs reading the mail again; a
 * gap costs the articles. */
export const harvestWindowStart = (
  brainRepository: string,
  before: string,
): string => {
  const root = triageRootPath(brainRepository)
  if (!existsSync(root)) return defaultWindowStart(before)
  const previous = readdirSync(root)
    .filter(
      (entry) =>
        isHarvestDate(entry) &&
        entry < before &&
        existsSync(join(root, entry, NEWSLETTER_SWEEP_MARKER)),
    )
    .toSorted()
    .at(-1)
  return previous === undefined
    ? defaultWindowStart(before)
    : daysBefore(previous, SWEEP_OVERLAP_DAYS)
}
