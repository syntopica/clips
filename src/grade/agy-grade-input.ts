import type { EvidenceMarkers } from './evidence-markers.ts'

/** One page as the agy grader takes it: where it is, its text, and the
 * evidence it cites with its total size. */
export type AgyGradeInput = {
  root: string
  pagePath: string
  pageText: string
  evidencePaths: readonly string[]
  evidenceBytes: number
  markers: EvidenceMarkers
}
