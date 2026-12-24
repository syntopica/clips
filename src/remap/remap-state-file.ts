import { readFile, writeFile } from 'node:fs/promises'
import { refExists } from '../git/ref-exists.ts'
import type { RecordedBrainCommit } from './recorded-brain-commit.ts'
import type { RemapOutcome } from './remap-outcome.ts'

/** Rewrites the commit one clip records, unless the new one is not in the
 * brain: a map entry pointing at a dropped commit (40 zeros) would replace a
 * stale record with a corrupt one. */
export const remapStateFile = async (
  file: string,
  brain: string,
  map: ReadonlyMap<string, string>,
  dryRun: boolean,
): Promise<RemapOutcome> => {
  const raw = await readFile(file, 'utf8')
  const current = (JSON.parse(raw) as RecordedBrainCommit).brainCommit
  if (current === null) return 'none'
  if (await refExists(brain, current)) return 'live'
  const next = map.get(current)
  if (next === undefined) return 'unmapped'
  if (!(await refExists(brain, next))) return 'unresolvable'
  if (!dryRun) await writeFile(file, raw.replace(current, next))
  return 'remapped'
}
