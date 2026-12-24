import type { EvidenceMarkers } from './evidence-markers.ts'

/** What a page cites and what of it is on disk. `cited` counts the entries of
 * its `sources:` list that name a source, found or not, and `resolved` those
 * with a file: one entry can have two files, so counting files instead hid an
 * entry that has none. */
export type CitedEvidence = {
  cited: number
  resolved: number
  markers: EvidenceMarkers
}
