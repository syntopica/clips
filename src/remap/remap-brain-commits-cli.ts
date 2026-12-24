import { currentSyntopicaConfig } from '../config/current-syntopica-config.ts'
import { remapBrainCommits } from './remap-brain-commits.ts'

/* One-off migration: rewrite the `brainCommit` recorded in every processed
 * clip's `state.json` through a `git filter-repo` commit map.
 *
 * `clips status` resolves the sha a clip records against the brain repository,
 * and a `git filter-repo` run gives every commit a new one. On 2026-09-02 that
 * made all 1,191 processed clips report `brainCommit <sha> does not resolve`.
 *
 * It is not a `clips` subcommand on purpose: its input is a machine-local,
 * single-use artifact that normally does not exist.
 *
 * Usage, from the instance directory:
 *   node <engine>/src/remap/remap-brain-commits-cli.ts [--dry-run] [--limit N] */
try {
  const limitFlag = process.argv.indexOf('--limit')
  const limit =
    limitFlag === -1
      ? Number.POSITIVE_INFINITY
      : Number(process.argv[limitFlag + 1])
  if (Number.isNaN(limit)) throw new Error('--limit needs a number')
  const { dataRoot, archive } = currentSyntopicaConfig()
  const dryRun = process.argv.includes('--dry-run')
  const counts = await remapBrainCommits(dataRoot, archive, dryRun, limit)
  const summary = [...counts].map(
    ([outcome, count]) => `${String(count)} ${outcome}`,
  )
  process.stdout.write(
    `${dryRun ? 'dry run: ' : ''}${summary.join(', ') || 'no processed clips'}\n`,
  )
} catch (error) {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  )
  process.exitCode = 1
}
