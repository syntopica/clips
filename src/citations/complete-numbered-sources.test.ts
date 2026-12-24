import { describe, expect, it } from 'vitest'

import { completeNumberedSources } from './complete-numbered-sources.ts'

const page = (count: number, ...body: readonly string[]): string =>
  [
    '---',
    'sources:',
    ...Array.from(
      { length: count },
      (_, index) => `  - https://example.com/${String(index + 1)}`,
    ),
    '---',
    '',
    'A claim.',
    '',
    ...body,
  ].join('\n')

const HEADING = '## Sources'

describe('completeNumberedSources', () => {
  it('adds the missing entries after the last one and before the next section', () => {
    const tail = ['', '## Later section', '', '- an ordinary item']
    const list = [
      HEADING,
      '',
      '- S1 — https://example.com/1',
      '- S2 —',
      '  https://example.com/2',
    ]
    expect(completeNumberedSources(page(4, ...list, ...tail))).toBe(
      page(
        4,
        ...list,
        '- S3 — https://example.com/3',
        '- S4 — https://example.com/4',
        ...tail,
      ),
    )
  })

  it('fills a gap in place and keeps the bracketed label style', () => {
    expect(
      completeNumberedSources(
        page(3, HEADING, '', '- [S1] first', '- [S3] third', ''),
      ),
    ).toBe(
      page(
        3,
        HEADING,
        '',
        '- [S1] first',
        '- [S2] https://example.com/2',
        '- [S3] third',
        '',
      ),
    )
  })

  it.each([
    ['a complete list', [HEADING, '', '- S1 - a', '- S2 - b']],
    ['a list with an unlabelled item', [HEADING, '', '- S1 - a', '- b']],
    ['a list that starts past S1', [HEADING, '', '- [S2] b']],
    ['labels out of order', [HEADING, '', '- S1 - a', '- S1 - b']],
    ['an unlabelled list', [HEADING, '', '- https://example.com/1']],
    ['a page with no list', ['## Notes', '', '- S1 - a']],
  ])('leaves %s alone', (_, body) => {
    const text = page(2, ...body)
    expect(completeNumberedSources(text)).toBe(text)
  })
})
