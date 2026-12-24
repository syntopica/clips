import { afterEach, describe, expect, it, vi } from 'vitest'
import { extractTranscriptPage } from './extract-transcript-page.ts'
import { missingTranscript } from './missing-transcript.ts'

const URL = 'https://www.youtube.com/watch?v=zmrPY6S1FwY'

const watchPage = (tracks: unknown[]): string => {
  const player = {
    videoDetails: {
      videoId: 'zmrPY6S1FwY',
      title: 'A talk',
      author: 'A speaker',
      shortDescription: 'A long description of the talk. '.repeat(8),
    },
    captions: { playerCaptionsTracklistRenderer: { captionTracks: tracks } },
  }
  return `<html><head><title>A talk</title></head><body><script>var ytInitialPlayerResponse = ${JSON.stringify(player)};</script></body></html>`
}

const TRACK = {
  baseUrl: 'https://www.youtube.com/api/timedtext?v=zmrPY6S1FwY',
  languageCode: 'en',
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('extractTranscriptPage', () => {
  it.each([
    ['answers 429', [TRACK], true],
    ['has nothing to ask for', [], false],
  ])(
    'does not take the description for the talk when the caption request %s',
    async (_case, tracks, temporary) => {
      vi.spyOn(console, 'error').mockReturnValue()
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockImplementation(async () =>
            Promise.resolve(new Response('', { status: 429 })),
          ),
      )
      const html = watchPage(tracks)

      expect(await extractTranscriptPage(html, URL)).toBeNull()
      expect(missingTranscript(html).temporary).toBe(temporary)
    },
  )

  it('keeps the talk when the captions answer', async () => {
    const words = 'These are the words that were really said. '.repeat(6)
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(async (address: string | URL | Request) =>
          Promise.resolve(
            JSON.stringify(address).includes('timedtext')
              ? new Response(
                  `<transcript><text start="0" dur="5">${words}</text></transcript>`,
                )
              : new Response('', { status: 500 }),
          ),
        ),
    )

    const page = await extractTranscriptPage(watchPage([TRACK]), URL)

    expect(page?.body).toContain('really said')
  })
})
