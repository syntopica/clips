import type { PagesRead } from '../reads/pages-read.ts'
import type { SynthesisResult } from '../synthesis/synthesis-result.ts'

/** One synthesizer run and the pages it was seen opening. */
export type ObservedSynthesis = {
  synthesis: SynthesisResult
  pagesRead: PagesRead
}
