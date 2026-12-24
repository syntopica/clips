import { describe, expect, it } from 'vitest'
import { blockListLines } from './block-list-lines.ts'

const KEY = 'contradictions:'

describe('blockListLines', () => {
  it('reads a sentence on the key line as one entry', () => {
    expect(blockListLines(`${KEY} A says 1, B says 2`, [])).toEqual([
      '  - A says 1, B says 2',
    ])
    expect(blockListLines(`${KEY} A says 1,`, ['  B says 2'])).toEqual([
      '  - A says 1, B says 2',
    ])
  })

  it('reads a block of text as one quoted entry', () => {
    expect(blockListLines(`${KEY} >-`, ["  A: it's 1,", '  B: 2'])).toEqual([
      "  - 'A: it''s 1, B: 2'",
    ])
  })

  it('keeps the entries under a key line that also holds one', () => {
    expect(blockListLines(`${KEY} first`, ['  - second'])).toEqual([
      '  - first',
      '  - second',
    ])
  })

  it.each(['', ' ~', ' null', ' []', " ''", ' ""', ' # none yet', ' none'])(
    'reads no entry in the empty value %j',
    (value) => {
      expect(blockListLines(`${KEY}${value}`, [])).toEqual([])
    },
  )

  it('leaves the entries of an ordinary list as written', () => {
    const rest = ['  # note', '  - one', '    more']
    expect(blockListLines(`${KEY} # open`, rest)).toEqual(rest)
  })
})
