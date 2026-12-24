import { existsSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { withFixtureSyntopicaConfig } from '../../testing/with-fixture-syntopica-config.ts'
import { runCommand } from '../run-command.ts'
import { BACKFILL_ASSETS_PATH } from './backfill-assets-path.ts'
import { captureAssets } from './capture-assets.ts'

vi.mock('../run-command.ts', () => ({ runCommand: vi.fn() }))

describe('captureAssets', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('runs the script the engine ships, whatever the data directory holds', async () => {
    await withFixtureSyntopicaConfig(async () => captureAssets('/clip'))

    expect(existsSync(BACKFILL_ASSETS_PATH)).toBe(true)
    expect(vi.mocked(runCommand).mock.calls[0]?.[1]).toEqual([
      BACKFILL_ASSETS_PATH,
      '/clip',
    ])
  })

  it('says so when the script could not run, without failing the clip', async () => {
    vi.mocked(runCommand).mockRejectedValue(new Error('spawn python3 ENOENT'))
    const stderr = vi.spyOn(process.stderr, 'write').mockReturnValue(true)

    await withFixtureSyntopicaConfig(async () => captureAssets('/clip'))

    expect(stderr).toHaveBeenCalledWith(
      '  images not saved for /clip: spawn python3 ENOENT\n',
    )
  })
})
