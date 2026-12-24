import { providersOutsideAuthor } from '../grade/providers-outside-author.ts'
import type { DraftCorrection } from '../synthesis/draft-correction.ts'
import type { WorkerSynthesisPort } from './worker-synthesis-port.ts'

/** The port as it is, or, for a correction, the port that leaves its jobs only
 * to the provider that wrote the draft. */
export const authorPinnedPort = (
  port: WorkerSynthesisPort,
  correction: DraftCorrection | undefined,
): WorkerSynthesisPort =>
  correction === undefined
    ? port
    : port.excluding(providersOutsideAuthor(correction.author))
