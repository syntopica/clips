import type { CliArguments } from './cli-arguments.ts'

/** The flags each command acts on. Any other flag is refused rather than
 * dropped: `clips pull --dry-run` used to collect the clips and push both
 * repositories, and `clips ingest --limit 1` worked through the whole queue. */
export const COMMAND_FLAGS: Record<CliArguments['command'], readonly string[]> =
  {
    audit: [],
    drain: ['--dry-run', '--limit'],
    grade: ['--page'],
    harvest: [
      '--capture-all',
      '--date',
      '--dry-run',
      '--promote',
      '--since',
      '--source',
    ],
    help: [],
    ingest: ['--auto-review', '--clip', '--dry-run', '--grade', '--manual'],
    pull: [],
    reconcile: ['--cited', '--dry-run'],
    requeue: ['--clip'],
    status: ['--items', '--json'],
  }
