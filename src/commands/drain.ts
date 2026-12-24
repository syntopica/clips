import { existsSync } from 'node:fs'
import { fetchUndrainedCaptures } from '../capture/fetch-undrained-captures.ts'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { runAsClipWriter } from '../harvest/promote/run-as-clip-writer.ts'
import { drainIntoStore } from './drain-into-store.ts'
import { formatDrainSummary } from './format-drain-summary.ts'

/** Take the phone's captures out of the capture service and into the clip
 * store.
 *
 * The direction is the design, not an implementation detail: the service holds
 * no GitHub credential and never pushes anywhere, so draining is a pull from
 * the machine that already has the credentials. The per-capture loop and its
 * failure shape are in `drainCaptures`.
 * SPEC: docs/superpowers/specs/2026-08-04-capture-service-design.md */
export const drain = async (
  clipsRepository: string,
  limit: number,
  dryRun: boolean,
): Promise<number> => {
  if (!existsSync(clipsRepository)) {
    process.stderr.write(
      `${clipsRepository} does not exist; run \`clips pull\` first\n`,
    )
    return EXIT_CODE.fatalLocal
  }

  let captures
  try {
    captures = await fetchUndrainedCaptures(limit)
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    )
    return EXIT_CODE.fatalLocal
  }
  process.stdout.write(formatDrainSummary(captures))
  if (captures.length === 0) return EXIT_CODE.success
  if (dryRun) {
    process.stdout.write('dry run: nothing fetched, nothing marked drained\n')
    return EXIT_CODE.success
  }

  return runAsClipWriter(clipsRepository, async () =>
    drainIntoStore(captures, clipsRepository),
  )
}
