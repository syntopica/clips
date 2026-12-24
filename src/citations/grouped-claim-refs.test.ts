import { describe, expect, it } from 'vitest'
import { groupedClaimRefs } from './grouped-claim-refs.ts'

describe('groupedClaimRefs', () => {
  it.each([
    '[S1, S99]',
    '[S3; S4]',
    '[S7-S9]',
    '[S7–9]',
    '[S1 S2]',
    '[S1 and S2]',
    '[S1,S2,OWN]',
    '[SNEW, S1]',
  ])('reports %s', (text) => {
    expect(groupedClaimRefs(`A claim ${text}.\n`)).toEqual([text])
  })

  it('reports one already linked into the sources list', () => {
    expect(groupedClaimRefs('A claim [[S1, S2]](#sources).\n')).toEqual([
      '[S1, S2]',
    ])
  })

  it.each([
    'Two claims [S1] [S2][OWN].',
    'Stored in [S3](https://example.com/s3) or [S3, S4](https://example.com).',
    'The [S3 bucket] and [S1 Pro].',
    'The convention is `[S1, S2]`.',
    '```\n[S1, S2]\n```',
    '## Sources\n\n- [S1, S2] - https://example.com',
  ])('leaves %j alone', (text) => {
    expect(groupedClaimRefs(`${text}\n`)).toEqual([])
  })
})
