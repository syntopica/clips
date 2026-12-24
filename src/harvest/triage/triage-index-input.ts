import type { TriageOutputRequest } from './triage-output-request.ts'

/** What the index of a triage run reports. `articles` is the whole list on
 * disk, and `carried` how many of them an earlier run of the same date gave. */
export type TriageIndexInput = Omit<TriageOutputRequest, 'brainRepository'> & {
  carried: number
}
