import type { MissingTranscript } from './missing-transcript-reason.ts'

/** Why a watch page gave no transcript, from the page itself. One that lists
 * caption tracks has a transcript the request for it did not bring, which
 * another run may get; one that lists none never will. */
export const missingTranscript = (html: string): MissingTranscript =>
  /"captionTracks"\s*:\s*\[\s*\{/u.test(html)
    ? { reason: 'the transcript could not be fetched', temporary: true }
    : { reason: 'the video has no transcript', temporary: false }
