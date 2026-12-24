import { describe, expect, it } from 'vitest'

import { captureStderr } from '../testing/capture-stderr.ts'
import { reportTriageGaps } from './report-triage-gaps.ts'
import type { TriagedArticle } from './triage/triaged-article.ts'
import { UNCLASSIFIED_VERDICT } from './triage/unclassified-verdict.ts'

const unread: TriagedArticle = {
  url: 'https://example.com/a',
  title: 'A',
  firstSeen: '2026-01-01',
  ...UNCLASSIFIED_VERDICT,
}
const read: TriagedArticle = { ...unread, reason: 'chosen' }

const report = async (
  triaged: readonly TriagedArticle[],
  skipped = 0,
): Promise<{ exitCode: number; stderr: string }> =>
  captureStderr(async () =>
    Promise.resolve(reportTriageGaps(triaged, skipped, 'worker') ? 0 : 1),
  )

describe('reportTriageGaps', () => {
  it('blames the configured runner when no batch was answered', async () => {
    const { exitCode, stderr } = await report([unread, unread])
    expect(exitCode).toBe(1)
    expect(stderr).toContain('the "worker" triage runner returned nothing')
    expect(stderr).not.toContain('codex')
  })

  it('counts a partial gap without failing the run', async () => {
    const { exitCode, stderr } = await report([unread, read])
    expect(exitCode).toBe(0)
    expect(stderr).toContain('1 of 2 articles got no verdict')
  })

  it('fails a run that skipped a collector', async () => {
    const { exitCode, stderr } = await report([read], 1)
    expect(exitCode).toBe(1)
    expect(stderr).toContain('1 collector(s) were skipped')
  })
})
