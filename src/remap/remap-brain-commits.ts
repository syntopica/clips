import { processedStateFiles } from './processed-state-files.ts'
import { readCommitMap } from './read-commit-map.ts'
import type { RemapOutcome } from './remap-outcome.ts'
import { remapStateFile } from './remap-state-file.ts'

export const remapBrainCommits = async (
  brain: string,
  archive: string,
  dryRun: boolean,
  limit: number,
): Promise<ReadonlyMap<RemapOutcome, number>> => {
  const map = await readCommitMap(brain)
  const counts = new Map<RemapOutcome, number>()
  for (const file of await processedStateFiles(archive)) {
    if ((counts.get('remapped') ?? 0) >= limit) break
    const outcome = await remapStateFile(file, brain, map, dryRun)
    counts.set(outcome, (counts.get(outcome) ?? 0) + 1)
    if (outcome !== 'none' && outcome !== 'live')
      process.stdout.write(`${outcome}  ${file}\n`)
  }
  return counts
}
