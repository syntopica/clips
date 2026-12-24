import { describe, expect, it } from 'vitest'
import type { Clip } from '../clips/clip.ts'
import { citedClipPaths } from './cited-clip-paths.ts'
import { clipPathsByArticle } from './clip-paths-by-article.ts'

const FORUM = 'https://forum.example/item'
const GUIDE = 'https://docs.example/guide'

const clip = (directory: string, url: string, normalized = url): Clip =>
  ({
    kind: 'clip',
    directory,
    metadata: { url, normalized_url: normalized },
  }) as Clip

describe('citedClipPaths', () => {
  const byArticle = clipPathsByArticle([
    // Saved before the query was kept, so both have the short address.
    clip('/one', `${FORUM}?id=1`, FORUM),
    clip('/two', `${FORUM}?id=2`, FORUM),
    clip('/guide', GUIDE),
    clip('/post', 'https://short.example/x', 'https://blog.example/post'),
  ])

  it.each([
    [`${FORUM}?id=1`, ['/one/index.md']],
    [`${FORUM}?id=3`, []],
    [FORUM, ['/one/index.md', '/two/index.md']],
    [`${GUIDE}?view=compact`, ['/guide/index.md']],
    ['https://short.example/x', ['/post/index.md']],
  ])('finds the clips of %s', (cited, paths) => {
    expect(citedClipPaths(byArticle, cited)).toEqual(paths)
  })
})
