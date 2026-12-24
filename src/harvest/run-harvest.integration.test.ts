import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { collectMediumArticles } from './collect-medium-articles.ts'
import { collectNewsletterArticles } from './collect-newsletter-articles.ts'
import type { HarvestedArticle } from './newsletter/harvested-article.ts'
import { runHarvest } from './run-harvest.ts'
import { classifyArticles } from './triage/classify-articles.ts'
import { NEWSLETTER_SWEEP_MARKER } from './triage/newsletter-sweep-marker.ts'
import { selectTriageRunner } from './triage/select-triage-runner.ts'
import type { TriageVerdict } from './triage/triage-verdict.ts'
import { UNCLASSIFIED_VERDICT } from './triage/unclassified-verdict.ts'

vi.mock('./collect-newsletter-articles.ts')
vi.mock('./collect-medium-articles.ts')
vi.mock('./triage/classify-articles.ts')
vi.mock('../config/configured-runner.ts', () => ({
  configuredRunner: () => null,
}))
vi.mock('./triage/configured-triage-topics.ts', () => ({
  configuredTriageTopics: () => ['agents', 'other'],
}))
vi.mock('./triage/select-triage-runner.ts')
vi.mock('./triage/select-triage-refiner.ts')

const DATE = '2026-08-08'
const EARLIER = '2026-08-07'

const article = (name: string): HarvestedArticle => ({
  url: `https://example.com/${name}`,
  title: name,
  firstSeen: EARLIER,
  sender: 'digest@news.example',
  count: 1,
})

const sweep = (names: string[], missingBodies: string[] = []): void => {
  vi.mocked(collectNewsletterArticles).mockReturnValue({
    articles: names.map((name) => article(name)),
    emailCount: names.length,
    linkCount: names.length,
    malformedLinks: 0,
    missingBodies,
    senders: [],
  })
}

const verdict = (given: Partial<TriageVerdict> = {}): void => {
  vi.mocked(classifyArticles).mockImplementation(async (articles) =>
    Promise.resolve(
      articles.map(({ url, title, firstSeen }) => ({
        url,
        title,
        firstSeen,
        bucket: 'review',
        topic: 'agents',
        reason: 'why',
        ...given,
      })),
    ),
  )
}

describe('runHarvest', () => {
  let brain: string
  let listed: (topic: string, date?: string) => string

  beforeEach(() => {
    brain = temporaryDir('run-harvest-')
    listed = (topic, date = DATE) =>
      join(brain, 'inbox', 'newsletter-triage', date, `${topic}.md`)
    vi.mocked(collectMediumArticles).mockResolvedValue([])
    verdict()
  })

  const harvest = async (
    source: string | null = null,
    date = DATE,
    since: string | null = null,
  ): Promise<number> =>
    runHarvest(brain, date, {
      source,
      since,
      date: null,
      dryRun: false,
      promote: false,
      captureAll: false,
    })

  it('keeps the newsletter articles and ticks when only the reading list runs again', async () => {
    sweep(['one', 'two', 'three'])
    await harvest()
    const file = listed('agents')
    writeFileSync(
      file,
      readFileSync(file, 'utf8').replace('- [ ] [two]', '- [x] [two]'),
    )
    vi.mocked(collectMediumArticles).mockResolvedValue(
      ['four', 'five', 'six', 'seven'].map((name) => article(name)),
    )

    expect(await harvest('medium-list')).toBe(EXIT_CODE.success)

    const text = readFileSync(file, 'utf8')
    expect(text).toContain('- [x] [two](https://example.com/two) - why')
    for (const name of ['one', 'three', 'four', 'seven'])
      expect(text).toContain(`- [ ] [${name}](https://example.com/${name})`)
  })

  it('does not write over a list the user keeps beside the topic files', async () => {
    sweep(['one'])
    await harvest()
    const mine = '# To read\n\n- [x] [mine](https://example.com/mine) - why\n'
    writeFileSync(listed('to-read'), mine)

    await harvest()

    expect(readFileSync(listed('to-read'), 'utf8')).toBe(mine)
    expect(readFileSync(listed('agents'), 'utf8')).not.toContain('[mine]')
  })

  it('moves the window only when the mail was read from where it stood', async () => {
    const marker = join(listed('agents'), '..', NEWSLETTER_SWEEP_MARKER)
    sweep(['one'])
    await harvest(null, DATE, article('one').firstSeen)
    expect(existsSync(marker)).toBe(false)

    await harvest(null, DATE, '2026-01-01')
    expect(existsSync(marker)).toBe(true)
  })

  it('leaves no file for a topic whose article moved', async () => {
    sweep(['one'])
    verdict({ bucket: 'ingest' })
    await harvest()
    verdict({ bucket: 'rejected', topic: 'other' })
    await harvest()

    expect(existsSync(listed('agents'))).toBe(false)
    expect(readFileSync(listed('other'), 'utf8')).toContain('## Rejected (1)')
  })

  it('offers an article once across overlapping windows', async () => {
    sweep(['one'])
    await harvest(null, EARLIER)
    sweep(['one', 'two'])
    await harvest()

    expect(readFileSync(listed('agents'), 'utf8')).not.toContain('[one]')
    expect(readFileSync(listed('agents'), 'utf8')).toContain('[two]')

    sweep(['one', 'two'])
    expect(await harvest(null, '2026-08-09')).toBe(EXIT_CODE.success)
    expect(existsSync(listed('agents', '2026-08-09'))).toBe(false)
  })

  it('offers an article again when no classifier ever answered for it', async () => {
    sweep(['one'])
    verdict({ reason: 'no verdict returned by the classifier' })
    await harvest(null, EARLIER)
    verdict()
    await harvest()

    expect(readFileSync(listed('agents'), 'utf8')).toContain('[one]')
  })

  it('does not move the window past an article the classifier never answered for', async () => {
    const marker = (date: string): boolean =>
      existsSync(join(listed('agents', date), '..', NEWSLETTER_SWEEP_MARKER))
    sweep(['one'])
    verdict({ reason: 'no verdict returned by the classifier' })
    await harvest(null, EARLIER)
    expect(marker(EARLIER)).toBe(false)

    await harvest(null, '2026-08-14')
    expect(marker('2026-08-14')).toBe(true)
  })

  it('moves the window when only a reading-list article got no answer', async () => {
    sweep(['one'])
    vi.mocked(collectMediumArticles).mockResolvedValue([
      { ...article('saved'), sender: 'medium-list' },
    ])
    vi.mocked(classifyArticles).mockImplementation(async (articles) =>
      Promise.resolve(
        articles.map(({ url, title, firstSeen, sender }) => ({
          url,
          title,
          firstSeen,
          ...(sender === 'medium-list'
            ? UNCLASSIFIED_VERDICT
            : { bucket: 'ingest', topic: 'agents', reason: 'why' }),
        })),
      ),
    )
    await harvest()

    const marker = join(listed('agents'), '..', NEWSLETTER_SWEEP_MARKER)
    expect(existsSync(marker)).toBe(true)
  })

  it('refuses a runner it does not know before it collects anything', async () => {
    vi.mocked(selectTriageRunner).mockImplementationOnce(() => {
      throw new Error('Unknown triage runner')
    })
    vi.mocked(collectNewsletterArticles).mockClear()

    await expect(harvest()).rejects.toThrow('Unknown triage runner')
    expect(collectNewsletterArticles).not.toHaveBeenCalled()
  })

  it('does not move the window past a message without a body', async () => {
    sweep(['one'], [DATE])
    await harvest()

    const marker = join(listed('agents'), '..', NEWSLETTER_SWEEP_MARKER)
    expect(existsSync(marker)).toBe(false)
  })
})
