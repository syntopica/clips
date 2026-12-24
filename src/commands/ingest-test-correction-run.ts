import type { SynthesisInput } from '../synthesis/synthesis-input.ts'
import type { IngestFixturePaths } from './ingest-fixture-paths.ts'

/** What an ingest whose reviewer refused the first draft left behind. */
export type CorrectionRun = {
  paths: IngestFixturePaths
  exit: number
  inputs: SynthesisInput[]
  diffs: string[]
}
