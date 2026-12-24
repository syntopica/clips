import { delimiter } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fakeCommand } from '../../testing/fake-command.ts'
import { vexaBodyTextKey } from './vexa-body-text-key.ts'

const answer = (html: string | null): void => {
  const directory = fakeCommand(
    'vexa',
    `cat <<'BODY'\n${JSON.stringify([{ body_html: html }])}\nBODY`,
  )
  vi.stubEnv('PATH', `${directory}${delimiter}${process.env['PATH'] ?? ''}`)
}

const keyOf = (html: string | null): string | null => {
  answer(html)
  return vexaBodyTextKey('m1')()
}

describe('vexaBodyTextKey', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('is one for two sends that differ in links, styles and spacing', () => {
    const first = keyOf(
      '<style>.a{}</style><p>Lower  prices</p><a href="https://t.example/1">Read</a> https://t.example/x1',
    )

    expect(first).not.toBeNull()
    expect(
      keyOf(
        '<style>.b{}</style><p>Lower prices</p>\n<a href="https://t.example/2">Read</a> https://t.example/x2',
      ),
    ).toBe(first)
  })

  it('differs for another text', () => {
    expect(keyOf('<p>Monday</p>')).not.toBe(keyOf('<p>Tuesday</p>'))
  })

  it('is unknown without a body or without words in it', () => {
    expect(keyOf(null)).toBeNull()
    expect(keyOf('<img src="https://t.example/1">')).toBeNull()
  })

  it('is unknown, and says why, when the store does not answer', () => {
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)
    const directory = fakeCommand('vexa', 'exit 3')
    vi.stubEnv('PATH', `${directory}${delimiter}${process.env['PATH'] ?? ''}`)

    expect(vexaBodyTextKey('m1')()).toBeNull()
    expect(stderr).toHaveBeenCalledOnce()
  })
})
