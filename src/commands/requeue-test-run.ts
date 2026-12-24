import { vi } from 'vitest'
import type { RequeueTestResult } from './requeue-test-result.ts'
import { requeue } from './requeue.ts'

/** Runs requeue and returns its exit code with everything it printed. */
export const runRequeue = async (
  brain: string,
  store: string,
  filter: string | null,
): Promise<RequeueTestResult> => {
  const written: string[] = []
  const capture = ((chunk: string): boolean => {
    written.push(chunk)
    return true
  }) as typeof process.stdout.write
  const out = vi.spyOn(process.stdout, 'write').mockImplementation(capture)
  const err = vi.spyOn(process.stderr, 'write').mockImplementation(capture)
  try {
    return {
      exitCode: await requeue(brain, store, filter),
      output: written.join(''),
    }
  } finally {
    out.mockRestore()
    err.mockRestore()
  }
}
