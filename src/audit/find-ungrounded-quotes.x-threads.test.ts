import { describe, expect, it } from 'vitest'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { writeTestFiles } from '../testing/write-test-files.ts'
import { findUngroundedQuotes } from './find-ungrounded-quotes.ts'

const THREAD = 'sources/x/tabs-20260807/thread-123.json'
const URL = 'https://x.com/someone/status/123'

/** The findings of a page quoting `quote` from `source`, with the thread that
 * url names scraped to disk. */
const findings = async (source: string, quote: string) => {
  const brain = temporaryDir('clips-audit-')
  writeTestFiles(brain, {
    [THREAD]: JSON.stringify({
      tweets: [
        { id: 123, text: 'He said "ship it"\nand the loop is the design' },
        { id: 124, text: 'which nobody expected' },
      ],
    }),
    'topics/a.md': `---\nsources:\n  - ${source}\n---\n\nThe thread says “${quote}” [S1].\n`,
  })
  return findUngroundedQuotes(brain, [])
}

describe('findUngroundedQuotes on a scraped X thread', () => {
  it.each([URL, THREAD])('reports words %s does not hold', async (source) => {
    expect(await findings(source, 'the loop is the whole design')).toEqual([
      expect.objectContaining({
        check: 'ungrounded-quote',
        subject: 'topics/a.md',
      }),
    ])
  })

  it.each([URL, THREAD])('reads %s past its JSON escapes', async (source) => {
    expect(
      await findings(source, 'said "ship it" and the loop is the design'),
    ).toEqual([])
    expect(await findings(source, 'the design which nobody expected')).toEqual(
      [],
    )
  })
})
