import { lastLine } from '../../capture/last-line.ts'
import { currentSyntopicaConfig } from '../../config/current-syntopica-config.ts'
import { runCommand } from '../run-command.ts'
import { BACKFILL_ASSETS_PATH } from './backfill-assets-path.ts'

/** Fetch every remote asset a freshly written clip references, so the capture
 * does not depend on someone else's CDN staying up.
 *
 * Delegates to `tools/capture/backfill_assets.py` rather than reimplementing the
 * fetch here. That script is the tested one - it found two real bugs against
 * live data (HTML-escaped URLs in attributes, and failures needing a nullable
 * hash column) - and duplicating its logic in TypeScript would mean two places
 * to keep correct for no gain, since this is transport work against untrusted
 * hosts. Same reasoning as `medium_transport.py`.
 *
 * Asset capture never fails a promotion. A clip whose text was captured is
 * worth keeping even if every image 404s; the script records per-asset status in
 * `assets.json` and the url index, so a partial capture is visible rather than
 * silent. Throwing here would discard a good clip over a dead thumbnail.
 *
 * A script that could not run at all records nothing, so that is printed. The
 * path used to point into the data directory, where the script has not been
 * since the engine was split out, and every promotion lost its images in
 * silence.
 * SPEC: docs/superpowers/specs/2026-07-30-capture-first-pipeline-design.md */
export const captureAssets = async (clipDirectory: string): Promise<void> => {
  try {
    await runCommand('python3', [BACKFILL_ASSETS_PATH, clipDirectory], {
      env: {
        ...process.env,
        SYNTOPICA_DATA: currentSyntopicaConfig().dataRoot,
      },
    })
  } catch (error) {
    process.stderr.write(
      `  images not saved for ${clipDirectory}: ${lastLine(error instanceof Error ? error.message : String(error))}\n`,
    )
  }
}
