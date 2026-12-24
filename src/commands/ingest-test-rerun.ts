import { vi } from 'vitest'
import type { PageGrader } from '../grade/page-grader.ts'
import { ingestInInstance } from './ingest-test-in-instance.ts'
import { options } from './ingest-test-options.ts'
import type { RerunResult } from './ingest-test-rerun-result.ts'
import { verdictReviewer } from './ingest-test-verdict-reviewer.ts'
import type { Repositories } from './repositories.ts'

/** A second run in which no model may write: the draft is already approved. */
export const rerun = async (
  repositories: Repositories,
  grader: PageGrader | null = null,
): Promise<RerunResult> => {
  const synthesize = vi.fn().mockRejectedValue(new Error('synthesized again'))
  const written: string[] = []
  const stdout = vi
    .spyOn(process.stdout, 'write')
    .mockImplementation((chunk: string | Uint8Array) => {
      written.push(String(chunk))
      return true
    })
  try {
    const exit = await ingestInInstance(repositories, options, {
      synthesizer: { synthesize },
      grader,
      reviewer: verdictReviewer('skip'),
    })
    return { exit, synthesize, output: written.join('') }
  } finally {
    stdout.mockRestore()
  }
}
