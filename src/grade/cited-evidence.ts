import type { EvidenceMarkers } from './evidence-markers.ts'

/** What a page cites and what of it is on disk. `cited` counts the entries of
 * its `sources:` list that name a source, found or not. */
export type CitedEvidence = { cited: number; markers: EvidenceMarkers }
