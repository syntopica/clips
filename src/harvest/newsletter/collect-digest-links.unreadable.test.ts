import { describe, expect, it } from 'vitest'
import { collectDigestLinks } from './collect-digest-links.ts'
import type { DigestBody } from './digest-body.ts'

const DATE = '2026-08-06'
const GOOD = '## [A Good Article](https://medium.com/@a/good-000000000001)'

const collect = (
  ...bodies: DigestBody[]
): ReturnType<typeof collectDigestLinks> =>
  collectDigestLinks({
    readDigests: () => bodies,
    readBodyHeaders: () => [],
    since: '2026-08-01',
    senderShapes: new Map([['digest@news.example', 'digest-links']]),
  })

describe('collectDigestLinks with mail it cannot read in full', () => {
  it.each(['https://[unsub]/x', 'https://<%=url%>', 'https://%CLICK_URL%'])(
    'skips the link %s and keeps every article',
    (address) => {
      const result = collect(
        { date: DATE, body: `### [Unsubscribe here](${address})` },
        { date: DATE, body: GOOD },
      )

      expect(result.articles.map((one) => one.title)).toEqual([
        'A Good Article',
      ])
      expect(result.malformedLinks).toBe(1)
    },
  )

  it('reports a message without a body instead of counting it as read', () => {
    const result = collect(
      { date: DATE, body: null },
      { date: DATE, body: GOOD },
    )

    expect(result.emailCount).toBe(1)
    expect(result.missingBodies).toEqual([DATE])
  })
})
