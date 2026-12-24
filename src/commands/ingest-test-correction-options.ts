import type { SynthesisResult } from '../synthesis/synthesis-result.ts'

/** How the second pass of a scripted correction differs from the ordinary
 * one: whether the reviewer is automatic, what the second draft says, what its
 * run reports, and what the second review answers. */
export type CorrectionOptions = {
  automatic?: boolean
  body?: string
  result?: Partial<SynthesisResult>
  secondVerdict?: 'apply' | 'skip' | 'claude'
}
