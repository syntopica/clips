import { capturePage } from '../capture/capture-page.ts'
import { countDrainAttempt } from '../capture/count-drain-attempt.ts'
import { forgetDrainAttempts } from '../capture/forget-drain-attempts.ts'
import { markCaptureDrained } from '../capture/mark-capture-drained.ts'
import { MAX_DRAIN_ATTEMPTS } from '../capture/max-drain-attempts.ts'
import { writeCapturedClip } from '../capture/write-captured-clip.ts'
import { articleDedupKey } from '../harvest/newsletter/article-dedup-key.ts'
import { normalizeArticleUrl } from '../harvest/newsletter/normalize-article-url.ts'
import { clipArticleKeys } from '../harvest/promote/clip-article-keys.ts'
import type { DrainCaptureInput } from './drain-capture-input.ts'
import type { DrainOutcome } from './drain-outcome.ts'

/** Take one capture out of the inbox: fetch its page into the clip store, then
 * mark it drained.
 *
 * A capture whose article is already in the store is marked drained without a
 * fetch. That is not a shortcut - the phone and the harvest reach the same
 * article all the time, and `/have` exists precisely because they did it
 * silently before. The URL has been handed over either way, which is all
 * `drained_at` claims.
 *
 * **A page that cannot be read still produces a clip and still drains.**
 * Leaving a permanent failure in the inbox meant retrying it forever while
 * `clips drain` stayed red - the always-fails shape. `capturePage` reports
 * rather than throws, and the body-less clip keeps the URL, the note and the
 * timestamp. A temporary one - no network, a 503, a locked keychain - stays in
 * the inbox until `MAX_DRAIN_ATTEMPTS`, because one short outage used to turn
 * the whole inbox into clips that never get their text.
 * SPEC: docs/superpowers/specs/2026-08-04-general-extraction-design.md */
export const drainCapture = async (
  input: DrainCaptureInput,
): Promise<DrainOutcome> => {
  const { capture, clipsRepository, clippedKeys } = input
  const { capture_id: id, url } = capture
  const known = (address: string): boolean =>
    clippedKeys.has(articleDedupKey(normalizeArticleUrl(address)))
  if (known(url)) {
    await markCaptureDrained(id)
    return { kind: 'already-clipped', reason: null }
  }
  const captured = await capturePage(url)
  if (
    captured.temporary &&
    (await countDrainAttempt(clipsRepository, id)) < MAX_DRAIN_ATTEMPTS
  )
    return { kind: 'retry-later', reason: captured.reason }
  // Asked again once a redirect has said which article this is.
  const duplicate = known(captured.url)
  if (!duplicate)
    writeCapturedClip({ capture, captured, clipsRepository, now: new Date() })
  for (const key of clipArticleKeys(url, normalizeArticleUrl(captured.url)))
    clippedKeys.add(key)
  await markCaptureDrained(id)
  await forgetDrainAttempts(clipsRepository, id)
  if (duplicate) return { kind: 'already-clipped', reason: null }
  return captured.page === null
    ? { kind: 'no-body', reason: captured.reason }
    : { kind: 'clipped', reason: null }
}
