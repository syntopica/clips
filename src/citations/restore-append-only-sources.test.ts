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
