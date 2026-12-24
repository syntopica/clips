import { describe, expect, it } from 'vitest'
import { bodyMessageLinks } from '../newsletter/body-message-links.ts'
import { htmlTextKey } from '../newsletter/html-text-key.ts'
import { parseBodyArticleUrl } from './parse-body-article-url.ts'
import { selectBodyMessage } from './select-body-message.ts'

const DAY = '2027-01-05'
const BODIES: Record<string, string> = {
  first: '<p>Morning issue</p>',
  second: '<p>Evening issue</p>',
}
/** As the store gives them, newest first. */
const MESSAGES = ['second', 'first'].map((id) => ({
  id,
  subject: 'Brief',
  date: DAY,
}))
const bodyOf = (id: string): string => BODIES[id] ?? ''

describe('selectBodyMessage', () => {
  it('finds each message of one day by the address the harvest gave it', () => {
    const links = bodyMessageLinks(
      'daily@digest.example',
      DAY,
      ['first', 'second'].map((id) => ({
        date: DAY,
        subject: 'Brief',
        textKey: () => htmlTextKey(bodyOf(id)),
      })),
    )
    const found = links.map(({ url }) => {
      const location = parseBodyArticleUrl(url)
      return location === null
        ? null
        : selectBodyMessage(location, MESSAGES, bodyOf)?.bodyHtml
    })

    expect(found).toEqual([BODIES['first'], BODIES['second']])
  })

  it('finds nothing when no message says what the address says', () => {
    const location = {
      sender: 'daily@digest.example',
      slug: 'brief',
      date: DAY,
      text: 'a1b2c3d4e5f6',
    }

    expect(selectBodyMessage(location, MESSAGES, bodyOf)).toBeNull()
  })

  it('takes the newest for an address without a day', () => {
    const location = {
      sender: 'daily@digest.example',
      slug: 'brief',
      date: null,
      text: null,
    }

    expect(selectBodyMessage(location, MESSAGES, bodyOf)?.bodyHtml).toBe(
      BODIES['second'],
    )
  })
})
