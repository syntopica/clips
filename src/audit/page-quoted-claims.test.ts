import { describe, expect, it } from 'vitest'
import { pageQuotedClaims } from './page-quoted-claims.ts'

const QUOTE = 'one two three four five six'

const page = (body: string): string =>
  `---
title: T
sources:
  - https://a.example/
  - SCHEMA.md
---

${body}
`

describe('pageQuotedClaims', () => {
  it('attributes a quotation to the marker that follows it', () => {
    expect(
      pageQuotedClaims(page('It reads "one two three four five six" [S1].')),
    ).toEqual([{ quote: QUOTE, ref: 'S1' }])
  })

  it('attributes each quotation on a line to its own marker', () => {
    expect(
      pageQuotedClaims(
        page(
          'It reads "one two three four five six" [S1], and "a b c d e f" [S2].',
        ),
      ),
    ).toEqual([
      { quote: QUOTE, ref: 'S1' },
      { quote: 'a b c d e f', ref: 'S2' },
    ])
  })

  it('drops a quotation no marker follows rather than guessing its source', () => {
    expect(
      pageQuotedClaims(
        page('A claim [S1], then "one two three four five six".'),
      ),
    ).toEqual([])
  })

  it('reads the rewritten marker form as well as the bare one', () => {
    expect(
      pageQuotedClaims(
        page('It reads "one two three four five six" [[S2]](#sources).'),
      ),
    ).toEqual([{ quote: QUOTE, ref: 'S2' }])
  })

  it('ignores a fenced block, a code span and the sources section', () => {
    expect(
      pageQuotedClaims(
        page(
          [
            '```',
            'echo "one two three four five six" [S1]',
            '```',
            '',
            'The convention is `"one two three four five six" [S1]`.',
            '',
            '## Sources',
            '',
            '- "one two three four five six" [S1]',
          ].join('\n'),
        ),
      ),
    ).toEqual([])
  })

  it.each([
    'It reads "one two three\nfour five six" [S1].',
    'It reads "one two three four five six"\n[S1].',
    '- It reads "one two three four\n  five six" [S1].',
  ])('finds a quotation that continues on the next line: %j', (body) => {
    expect(pageQuotedClaims(page(body))).toEqual([{ quote: QUOTE, ref: 'S1' }])
  })

  it.each([
    'It reads "one two three four five six".\n\nAnother claim [S1].',
    '- It reads "one two three four five six".\n- Another claim [S1].',
  ])('takes no marker from the next paragraph or item: %j', (body) => {
    expect(pageQuotedClaims(page(body))).toEqual([])
  })

  it('reads a paragraph with a stray quote mark line by line', () => {
    const body = 'A 5" screen.\nIt reads "one two three four five six" [S1].'
    expect(pageQuotedClaims(page(body))).toHaveLength(1)
  })
})
