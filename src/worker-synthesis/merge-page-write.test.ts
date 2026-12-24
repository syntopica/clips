import { describe, expect, it } from 'vitest'
import { mergePageWrite } from './merge-page-write.ts'

const PAGE = `---
title: X
updated: 2026-01-01
aliases:
  - y
sources:
  - https://a.example
---

Summary.

## A

Text a.

### A one

Text a1.

## B

\`\`\`sh
# not a heading
\`\`\`

## Related

- [[topics/z]]

## Contested

- 2026-01-01: old
`

const merged = (returned: string): string => {
  const result = mergePageWrite(PAGE, returned)
  if ('refused' in result) throw new Error(result.refused)
  return result.content
}

const refused = (returned: string, page = PAGE): string => {
  const result = mergePageWrite(page, returned)
  return 'refused' in result ? result.refused : 'accepted'
}

describe('mergePageWrite', () => {
  it('gives back a page returned whole', () => {
    expect(merged(PAGE)).toBe(PAGE)
  })

  it('changes one section and keeps every part the answer left out', () => {
    expect(merged('## A\n\nNew a.\n')).toBe(PAGE.replace('Text a.', 'New a.'))
  })

  it('updates the frontmatter and keeps a key the answer dropped', () => {
    const page = merged(
      '---\ntitle: X\nupdated: 2026-02-02\nsources:\n  - https://a.example\n  - https://b.example\n---\n',
    )
    expect(page).toContain('updated: 2026-02-02')
    expect(page).toContain('  - https://b.example\naliases:\n  - y\n---\n')
    expect(page).toContain('\nSummary.\n\n## A\n')
  })

  it('keeps a recorded contradiction the answer did not repeat', () => {
    const page = PAGE.replace(
      'sources:',
      "contradictions:\n  - 'a says 1: b says 2'\nsources:",
    )
    const result = mergePageWrite(
      page,
      '---\ntitle: X\ncontradictions:\n- c says 3\n- "a says 1: b says 2"\n---\n',
    )

    expect('content' in result && result.content).toContain(
      "contradictions:\n  - 'a says 1: b says 2'\n  - c says 3\nupdated",
    )
  })

  it('keeps a contradiction written on the key line, on either side', () => {
    const inline = (text: string) =>
      `---\ntitle: X\ncontradictions: ${text}\n---\n`
    const result = mergePageWrite(inline('A says 1'), inline('B says 2'))

    expect('content' in result && result.content).toContain(
      'contradictions:\n  - A says 1\n  - B says 2\n',
    )
  })

  it('adds a section ahead of the closing lists', () => {
    expect(merged('## C\n\nText c.')).toBe(
      PAGE.replace('## Related', '## C\n\nText c.\n\n## Related'),
    )
  })

  it('adds a subsection under a parent returned as a bare heading', () => {
    expect(merged('## A\n\n### A two\n\nText a2.')).toBe(
      PAGE.replace('## B', '### A two\n\nText a2.\n\n## B'),
    )
  })

  it('keeps a comment line in a code fence out of the headings', () => {
    expect(merged('## B\n\n```sh\n# other\n```\n')).toBe(
      PAGE.replace('# not a heading', '# other'),
    )
  })

  it('refuses an answer whose place on the page is a guess', () => {
    expect(refused('### Loose\n\nx')).toMatch(/names no section it belongs to/)
    expect(refused('## B\n\n### A one\n\nx')).toMatch(/under another section/)
    expect(refused('## A\n\nx\n\n## A\n\ny')).toMatch(/more than once/)
    expect(refused('## A\n\nx', '## A\n\n1\n\n## A\n\n2\n')).toMatch(
      /more than one section/,
    )
    expect(refused('Stray.', '# T\n\nSummary.\n')).toMatch(/under no heading/)
  })
})
