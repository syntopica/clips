import { describe, expect, it } from 'vitest'
import { daysBefore } from '../days-before.ts'
import { articleKey } from './article-key.ts'
import type { BodyHeader } from './body-header.ts'
import { bodyMessageLinks } from './body-message-links.ts'
import { isKnownArticle } from './is-known-article.ts'

const SENDER = 'daily@digest.example'

const message = (date: string, text: string | null): BodyHeader => ({
  date,
  subject: 'Daily brief',
  textKey: () => text,
})

/** One sweep a day, each reading from two days before, as the harvest does. */
const offeredBySweeps = (
  mail: readonly BodyHeader[],
  days: readonly string[],
): string[] => {
  const known = new Set<string>()
  return days.flatMap((day) => {
    const since = daysBefore(day, 2)
    const arrived = mail.filter((one) => one.date <= day)
    const fresh = bodyMessageLinks(SENDER, since, arrived).filter(
      (link) => !isKnownArticle(link.url, known),
    )
    for (const link of fresh) known.add(articleKey(link.url))
    return [...new Set(fresh.map((link) => link.url))]
  })
}

const FIRST_DAY = '2027-01-05'
const DAYS = [5, 6, 7, 8, 9, 10].map(
  (day) => `2027-01-${String(day).padStart(2, '0')}`,
)

describe('bodyMessageLinks', () => {
  it('offers every issue of a daily newsletter that keeps its subject once', () => {
    const offered = offeredBySweeps(
      DAYS.map((day) => message(day, `issue of ${day}`)),
      DAYS,
    )

    expect(offered).toEqual(
      DAYS.map((day) => `vexa://digest.example/daily/daily-brief/${day}`),
    )
  })

  it('offers an announcement sent again two days later once', () => {
    const mail = [message(FIRST_DAY, 'same'), message('2027-01-07', 'same')]

    expect(offeredBySweeps(mail, DAYS)).toHaveLength(1)
  })

  it('keeps the address of a resend when the window starts after the first', () => {
    const mail = [message(FIRST_DAY, 'same'), message('2027-01-07', 'same')]

    expect(bodyMessageLinks(SENDER, '2027-01-06', mail)).toMatchObject([
      {
        url: 'vexa://digest.example/daily/daily-brief/2027-01-05',
        date: '2027-01-07',
      },
    ])
  })

  it('takes messages whose text cannot be read for different articles', () => {
    const mail = [message(FIRST_DAY, null), message('2027-01-06', null)]
    const urls = bodyMessageLinks(SENDER, FIRST_DAY, mail).map(({ url }) => url)

    expect(new Set(urls).size).toBe(2)
  })

  it('reads no text when no subject comes back within the resend days', () => {
    const unread = (date: string): BodyHeader => ({
      ...message(date, ''),
      textKey: () => {
        throw new Error('read a body')
      },
    })

    expect(
      bodyMessageLinks(SENDER, '2027-01-01', [
        unread(FIRST_DAY),
        unread('2027-01-12'),
      ]),
    ).toHaveLength(2)
  })

  it('gives two messages of one day an address each', () => {
    const mail = [
      message(FIRST_DAY, 'a1b2c3d4e5f6a1b2c3'),
      message(FIRST_DAY, 'f6e5d4c3b2a1f6e5d4'),
      message('2027-01-06', 'f6e5d4c3b2a1f6e5d4'),
    ]

    expect(offeredBySweeps(mail, DAYS)).toEqual([
      'vexa://digest.example/daily/daily-brief/2027-01-05',
      'vexa://digest.example/daily/daily-brief/2027-01-05/f6e5d4c3b2a1',
    ])
  })
})
