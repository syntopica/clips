import { EXIT_CODE } from '../cli/exit-code.ts'
import type { HarvestOptions } from '../commands/harvest-options.ts'
import { configuredRunner } from '../config/configured-runner.ts'
import { collectHarvest } from './collect-harvest.ts'
import { formatHarvestSummary } from './format-harvest-summary.ts'
import { reportTriageGaps } from './report-triage-gaps.ts'
import { classifyArticles } from './triage/classify-articles.ts'
import { completesNewsletterSweep } from './triage/completes-newsletter-sweep.ts'
import { harvestWindowStart } from './triage/harvest-window-start.ts'
import { markNewsletterSweep } from './triage/mark-newsletter-sweep.ts'
import { selectTriageRefiner } from './triage/select-triage-refiner.ts'
import { selectTriageRunner } from './triage/select-triage-runner.ts'
import { triagedArticleKeys } from './triage/triaged-article-keys.ts'
import { writeTriageOutput } from './triage/write-triage-output.ts'

/** The sweep itself: collect, classify, write one dated triage run.
 *
 * `--dry-run` stops after deduplication, which is the honest boundary because
 * classification is the first stage that spends anything.
 * SPEC: docs/superpowers/specs/2026-07-29-newsletter-harvest-design.md */
export const runHarvest = async (
  brainRepository: string,
  date: string,
  options: HarvestOptions,
): Promise<number> => {
  const windowStart = harvestWindowStart(brainRepository, date)
  const since = options.since ?? windowStart
  // A given `--since` asks for that window again, so nothing is left out of it.
  const triagedKeys =
    options.since === null
      ? triagedArticleKeys(brainRepository, date)
      : new Set<string>()
  const run = await collectHarvest(options.source, date, since, triagedKeys)
  process.stdout.write(formatHarvestSummary(date, run))
  process.stdout.write(`  mail since       ${since}\n`)
  process.stdout.write(`  saved articles   ${String(run.savedCount)}\n`)
  if (options.dryRun) {
    process.stdout.write('dry run: stopping before classification\n')
    return EXIT_CODE.success
  }
  if (run.articles.length === 0) {
    if (run.alreadyTriaged > 0 && run.skipped === 0) {
      process.stdout.write('nothing new since the earlier runs\n')
      return EXIT_CODE.success
    }
    process.stderr.write(
      'nothing harvested - every requested collector came back empty\n',
    )
    return EXIT_CODE.fatalLocal
  }

  const triageRunner = configuredRunner('triage')
  const triaged = await classifyArticles(
    run.articles,
    selectTriageRunner(triageRunner),
    selectTriageRefiner(configuredRunner('triageRefiner')),
  )
  const directory = writeTriageOutput({
    brainRepository,
    date,
    emailCount: run.emailCount,
    linkCount: run.linkCount,
    articles: triaged,
  })
  process.stdout.write(`  triage written   ${directory}\n`)
  // A `--since` later than the window leaves mail between the two unread.
  if (since <= windowStart && completesNewsletterSweep(run, date))
    markNewsletterSweep(directory, since, run.emailCount)
  return reportTriageGaps(triaged, run.skipped, triageRunner)
    ? EXIT_CODE.success
    : EXIT_CODE.fatalLocal
}
