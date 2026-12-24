import { beforeEach, describe, expect, it, vi } from 'vitest'
import { capturePage } from './capture-page.ts'
import { fetchPage } from './fetch-page.ts'

vi.mock('./fetch-page.ts', () => ({ fetchPage: vi.fn() }))

const SHORT = 'https://short.example/x'
const ARTICLE = 'https://example.com/posts/article'
const PROSE = 'Enough words to clear the minimum length of a page. '.repeat(5)
const HTML = `<html><head><title>T</title></head><body><article><p>${PROSE}<a href="other">more</a></p></article></body></html>`

const failure = (code: unknown): Error =>
  Object.assign(new Error(`${ARTICLE} returned something`), { code })

describe('capturePage', () => {
  beforeEach(() => {
    vi.mocked(fetchPage).mockReset()
  })

  it('reads a redirected page against the address that served it', async () => {
    vi.mocked(fetchPage).mockResolvedValue({ html: HTML, url: ARTICLE })

    const captured = await capturePage(SHORT)

    expect(captured.url).toBe(ARTICLE)
    expect(captured.page?.body).toContain('https://example.com/posts/other')
  })

  it.each([
    [75, true],
    ['ENOENT', true],
    [undefined, true],
    [1, true],
    [65, false],
    [2, false],
  ])('reads a transport failure with code %s', async (code, temporary) => {
    vi.mocked(fetchPage).mockRejectedValue(failure(code))

    expect(await capturePage(ARTICLE)).toMatchObject({ page: null, temporary })
  })

  it('asks again with the session when a short link ends on Medium', async () => {
    const post = 'https://medium.com/@a/post-0123456789ab'
    vi.mocked(fetchPage).mockResolvedValue({ html: HTML, url: post })

    await capturePage(SHORT)

    expect(vi.mocked(fetchPage).mock.calls).toEqual([[SHORT], [post]])
  })
})
