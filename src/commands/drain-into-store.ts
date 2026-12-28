import type { UndrainedCapture } from '../capture/undrained-capture.ts'
import { EXIT_CODE } from '../cli/exit-code.ts'
import { discoverClips } from '../clips/discover-clips.ts'
import { clippedArticleKeys } from '../harvest/promote/clipped-article-keys.ts'
import { drainCaptures } from './drain-captures.ts'

/** Drain the captures into the clip store, print what came of them and return
 * the exit code. The caller holds the clip writer lock, so what the store has
 * is read after it was taken. */
export const drainIntoStore = async (
  captures: readonly UndrainedCapture[],
  clipsRepository: string,
): Promise<number> => {
  const clippedKeys = clippedArticleKeys(await discoverClips(clipsRepository))
  const { clipped, alreadyClipped, withoutBody, failed } = await drainCaptures(
    captures,
    clipsRepository,
    clippedKeys,
  )
  process.stdout.write(
    `  clips written    ${String(clipped)}\n  without a body   ${String(withoutBody)}\n  already clipped  ${String(alreadyClipped)}\n`,
  )
  if (failed > 0) {
    process.stderr.write(
      `${String(failed)} captures stay in the inbox for the next run\n`,
    )
    return EXIT_CODE.fatalLocal
  }
  if (clipped + withoutBody > 0)
    process.stdout.write(
      'commit and push the new clips in the configured capture archive, then run `clips ingest`\n',
    )
  return EXIT_CODE.success
}
