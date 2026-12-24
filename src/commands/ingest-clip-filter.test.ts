import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EXIT_CODE } from '../cli/exit-code.ts'
import type { Clip } from '../clips/clip.ts'
import { discoverClips } from '../clips/discover-clips.ts'
import { temporaryDir } from '../testing/temporary-dir.ts'
import { clipFilterRefusal } from './clip-filter-refusal.ts'
import { ingestDryRun } from './ingest-dry-run.ts'

vi.mock('../clips/order-clips.ts', () => ({
  orderClips: (clips: readonly Clip[]) => clips,
}))
vi.mock('../clips/discover-clips.ts', () => ({ discoverClips: vi.fn() }))

const PREFIX = '01M098Y2'

const clip = (id: string): Clip =>
  ({ kind: 'clip', directory: id, metadata: { clip_id: id } }) as Clip

const clips = [clip(`${PREFIX}AA`), clip(`${PREFIX}BB`), clip('01M099ZZCC')]

describe('the --clip of an ingest', () => {
  let printed = ''

  const collect = (chunk: string | Uint8Array): boolean => {
    printed += String(chunk)
    return true
  }

  beforeEach(() => {
    printed = ''
    vi.mocked(discoverClips).mockResolvedValue(clips)
    vi.spyOn(process.stdout, 'write').mockImplementation(collect)
    vi.spyOn(process.stderr, 'write').mockImplementation(collect)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  const dryRun = async (filter: string): Promise<number> => {
    const repository = temporaryDir('clips-dry-run-')
    return ingestDryRun(repository, repository, filter)
  }

  it('refuses a prefix two clips have, and names both', async () => {
    const refusal = `--clip ${PREFIX} matches 2 clips: ${PREFIX}AA, ${PREFIX}BB`

    expect(clipFilterRefusal(clips, PREFIX)).toBe(refusal)
    expect(await dryRun(PREFIX)).toBe(EXIT_CODE.fatalLocal)
    expect(printed).toBe(`${refusal}\n`)
  })

  it('takes a prefix of one clip, and no filter at all', () => {
    expect(clipFilterRefusal(clips, `${PREFIX}A`)).toBeNull()
    expect(clipFilterRefusal(clips, null)).toBeNull()
  })

  it('says on a dry run that no clip has the id', async () => {
    expect(await dryRun('01XXXX')).toBe(EXIT_CODE.success)
    expect(printed).toBe(
      'no clip matched --clip 01XXXX; nothing was ingested\n',
    )
  })
})
