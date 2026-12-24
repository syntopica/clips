import { describe, expect, it } from 'vitest'
import { pageSources } from '../audit/page-sources.ts'
import { restoreAppendOnlySources } from './restore-append-only-sources.ts'

const page = (sources: string, body = 'A claim [S1]. Another [S2].') =>
  `---\ntitle: X\nsources:\n${sources}updated: 2026-10-05\n---\n\n${body}\n`

const COMMITTED = page('  - https://a.example\n  - "https://b.example"\n')

describe('restoreAppendOnlySources', () => {
  it('puts the committed entries back in order and appends the new ones', () => {
    const proposed = page(
      '  - https://new.example\n  - "https://b.example"\n  - https://a.example\n',
    )

    expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(
      page(
        '  - https://a.example\n  - "https://b.example"\n  - https://new.example\n',
      ),
    )
  })

  it('restores an entry the rewrite dropped', () => {
    const proposed = page('  - https://b.example\n  - https://new.example\n')

    expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(
      page(
        '  - https://a.example\n  - "https://b.example"\n  - https://new.example\n',
      ),
    )
  })

  it('leaves a page whose list only appended untouched', () => {
    const proposed = page(
      '  - https://a.example\n  - "https://b.example"\n  - https://new.example\n',
    )

    expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(proposed)
  })

  it.each(['No markers here.', 'Only the new one [SNEW].'])(
    'restores what an answer listing only its clip left out: %s',
    (body) => {
      const proposed = page('  - https://c.example\n', body)

      expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(
        page(
          '  - https://a.example\n  - "https://b.example"\n  - https://c.example\n',
          body,
        ),
      )
    },
  )

  it.each([
    'sources: [https://b.example, "https://c.example"]\n',
    'sources: [\n  https://b.example,\n  "https://c.example",\n]\n',
  ])('reads a returned list written in brackets: %s', (sources) => {
    const proposed = COMMITTED.replace(/sources:[\s\S]*?(?=updated)/u, sources)

    expect(pageSources(restoreAppendOnlySources(COMMITTED, proposed))).toEqual([
      'https://a.example',
      'https://b.example',
      'https://c.example',
    ])
  })

  it.each([
    'sources: [https://a.example, https://b.example]\n',
    'sources:\n# the first two\n  - https://a.example\n# next\n  - https://b.example\n',
    'sources:\n  - url: https://a.example\n    title: A\n  - url: "https://b.example"\n',
    'sources:\r\n  - https://a.example\r\n  - https://b.example\r\n',
  ])('keeps the committed entries of a list written as %j', (sources) => {
    const written = COMMITTED.replace(/sources:[\s\S]*?(?=updated)/u, sources)
    const committed = sources.includes('\r')
      ? written.replaceAll(/\r?\n/gu, '\r\n')
      : written
    const proposed = page('  - https://c.example\n')

    expect(pageSources(restoreAppendOnlySources(committed, proposed))).toEqual([
      'https://a.example',
      'https://b.example',
      'https://c.example',
    ])
  })

  it('keeps two lines of free text that open with the same word', () => {
    const committed = page('  - capture archive clip 12\n')
    const proposed = page(
      '  - capture archive clip 14\n  - https://c.example\n',
    )

    expect(restoreAppendOnlySources(committed, proposed)).toContain(
      '  - capture archive clip 12\n  - capture archive clip 14\n  - https://c.example\n',
    )
  })

  it('lets a page without claim markers be reordered', () => {
    const proposed = page(
      '  - https://b.example\n  - https://a.example\n',
      'No markers here.',
    )

    expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(proposed)
  })

  it('reads a list without indentation and gives it the committed one', () => {
    const proposed = page('- https://c.example\n- https://a.example\n')

    expect(pageSources(proposed)).toEqual([
      'https://c.example',
      'https://a.example',
    ])
    expect(restoreAppendOnlySources(COMMITTED, proposed)).toBe(
      page(
        '  - https://a.example\n  - "https://b.example"\n  - https://c.example\n',
      ),
    )
  })
})
