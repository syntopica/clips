import { describe, expect, it } from 'vitest'
import { sensitiveDiffRefusal } from './sensitive-diff-refusal.ts'

const PUBLIC_PAGE = 'topics/nativephp.md'

const header = (path: string): string =>
  `diff --git a/${path} b/${path}\n--- a/${path}\n+++ b/${path}\n+text\n`

describe('sensitiveDiffRefusal', () => {
  it('passes a diff that only touches public directories', () => {
    expect(sensitiveDiffRefusal(header(PUBLIC_PAGE), [])).toBeNull()
  })

  it('refuses a diff touching a business page', () => {
    expect(sensitiveDiffRefusal(header('business/companies.md'), [])).toBe(
      'the diff touches a business/ page or its entry in the index, which is never sent to an automatic reviewer',
    )
  })

  it('refuses when the sensitive page is one of several files', () => {
    const diff = header(PUBLIC_PAGE) + header('people/phil.md')
    expect(sensitiveDiffRefusal(diff, [])).toContain('people/')
  })

  it('reads file headers, not added text naming a directory', () => {
    const diff = `${header(PUBLIC_PAGE)}+see business/companies.md\n`
    expect(sensitiveDiffRefusal(diff, [])).toBeNull()
  })

  it.each([' ', '+', '-'])(
    'refuses an index entry of a sensitive page in a line marked %j',
    (mark) => {
      const diff = `${header('index.md')}${mark}- [[people/phil]] - a summary\n`
      expect(sensitiveDiffRefusal(diff, [])).toContain('people/')
    },
  )

  it('refuses a sensitive path git lists, whatever the headers say', () => {
    expect(
      sensitiveDiffRefusal(header(PUBLIC_PAGE), ['people/año.md', PUBLIC_PAGE]),
    ).toContain('people/')
  })

  it.each([
    'diff --git "a/people/a\\303\\261o.md" "b/people/a\\303\\261o.md"',
    'diff --git people/phil.md people/phil.md',
    'diff --git i/people/phil.md w/people/phil.md',
  ])('refuses a header it cannot read: %s', (line) => {
    expect(sensitiveDiffRefusal(`${line}\n+text\n`, [])).toContain(
      'cannot be read',
    )
  })
})
