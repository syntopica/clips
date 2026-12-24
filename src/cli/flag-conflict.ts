import type { CliArguments } from './cli-arguments.ts'

/** Why two flags of one command cannot be combined, or null when they can.
 *
 * Each pair here is one where the second flag would be ignored. Promoting
 * fetches and writes every ticked entry, so `harvest --promote --dry-run` is
 * the one that would do what the caller asked it not to. */
export const flagConflict = (args: CliArguments): string | null => {
  if (args.items && !args.json) return '--items needs --json'
  if (args.captureAll && !args.promote) return '--capture-all needs --promote'
  if (!args.promote) return null
  if (args.dryRun) return '--promote has no --dry-run'
  if (args.source !== null) return '--promote does not take --source'
  if (args.since !== null) return '--promote does not take --since'
  return null
}
