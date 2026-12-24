import type { PromoteFailure } from './promote-failure.ts'
import type { TickedArticle } from './ticked-article.ts'

/** The outstanding-failure block a promote run prints, most-attempted first.
 *
 * It exists because the failure that started this was invisible: five of 79
 * ticked articles never became clips in the 2026-08-08 batch and nothing said
 * so, because the only trace was a stderr line in a scrollback nobody kept.
 * Printing the count next to each url is what separates "Medium 403'd once
 * again, rerun" from "this one has been refused ten times, drop it".
 *
 * The command is spelled out because nothing retries on its own: a promote
 * reads one date, and the daily job reads today's. An entry a `--capture-all`
 * run tried without a tick needs that flag again; a run without it says that it
 * left the entry out. */
export const formatPromoteFailures = (
  failures: readonly PromoteFailure[],
  date: string,
  captureAll: boolean,
  attempted: readonly TickedArticle[],
): string => {
  if (failures.length === 0) return ''
  const lines = [
    `  unfetched so far ${String(failures.length)} - try again with: clips harvest --promote${captureAll ? ' --capture-all' : ''} --date ${date}`,
  ]
  const urls = new Set(attempted.map((article) => article.url))
  for (const failure of [...failures].toSorted(
    (left, right) => right.attempts - left.attempts,
  ))
    lines.push(
      `    ${String(failure.attempts)}x ${failure.url} - ${failure.lastError}${urls.has(failure.url) ? '' : ' (not ticked, so not tried)'}`,
    )
  lines.push('')
  return lines.join('\n')
}
