import { fileURLToPath } from 'node:url'

/** Resolved from this module's own URL: the script ships with the engine, and
 * an instance's data directory has no copy of it. */
export const BACKFILL_ASSETS_PATH = fileURLToPath(
  new URL('../../../tools/capture/backfill_assets.py', import.meta.url),
)
