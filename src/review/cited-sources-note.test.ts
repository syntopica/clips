import { describe, expect, it } from 'vitest'
import { citedSourcesNote } from './cited-sources-note.ts'

const PATH = 'brain/topics/x.md'
const PAGE = [
  '---',
  'sources:',
  '  - https://one.example/a',
  '  - https://two.example/b',
  '---',
  '',
  'Body.',
].join('\n')

const diffAdding = (line: string): string =>
  [
    `diff --git a/${PATH} b/${PATH}`,
    `--- a/${PATH}`,
    `+++ b/${PATH}`,
    ' Kept claim. [S1]',
    `+${line}`,
    'diff --git a/brain/topics/y.md b/brain/topics/y.md',
    '+Another page. [S1]',
  ].join('\n')

describe('citedSourcesNote', () => {
  it('names the entry behind each marker the page gains, once', () => {
    const diff = diffAdding('New claim. [[S2]](#sources) And more. [S2]')

    expect(citedSourcesNote(diff, PATH, PAGE)).toBe(
      `${PATH} S2 = https://two.example/b\n`,
    )
  })

  it('says so when a marker names no entry', () => {
    expect(citedSourcesNote(diffAdding('Claim. [S9]'), PATH, PAGE)).toBe(
      `${PATH} S9 = (no such entry)\n`,
    )
  })

  it('is empty when nothing positional is cited', () => {
    expect(citedSourcesNote(diffAdding('Mine. [OWN]'), PATH, PAGE)).toBe('')
  })

  it('is empty for a page with no sources and for an untouched one', () => {
    expect(citedSourcesNote(diffAdding('Claim. [S2]'), PATH, 'Body.')).toBe('')
    expect(citedSourcesNote(diffAdding('Claim. [S2]'), 'other.md', PAGE)).toBe(
      '',
    )
  })
})
