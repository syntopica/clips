import type { Mock } from 'vitest'

/** What a second ingest run returned and printed, and its synthesizer spy. */
export type RerunResult = { exit: number; synthesize: Mock; output: string }
